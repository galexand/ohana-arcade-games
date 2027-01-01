import { INGREDIENT_IDS } from '../data/ingredients.js';
import { VIP_COURSES, createRushOrder, getChef, getRecipe } from '../data/recipes.js';
import { applyMixDelta, createStation, stepStation, triggerChop, triggerFlip, triggerGarnish } from './stations.js';

export const FEVER_MAX = 100;
export const FEVER_DURATION = 8.0;

export function computeChefGrade(avgPrecision) {
  if (avgPrecision >= 92) return 'S';
  if (avgPrecision >= 80) return 'A';
  if (avgPrecision >= 65) return 'B';
  return 'C';
}

export function createSession(options = {}) {
  const mode = options.mode === 'rush' || options.mode === 'vip' ? options.mode : 'story';
  const chefDef = getChef(options.chef || 'capy');
  const recipe = mode === 'rush'
    ? createRushOrder(0, options.rng || Math.random)
    : mode === 'vip'
      ? VIP_COURSES[0]
      : getRecipe(options.recipeIdx || 0);

  return {
    mode,
    chef: chefDef.id,
    chefDef,
    recipe,
    vipCourseIdx: 0,
    coursesServed: 0,
    allPrecisions: [],
    chefGrade: 'A',
    phase: 'intro', // 'title' | 'intro' | 'ing' | 'act' | 'trans' | 'result' | 'rushOver' | 'vipDone'
    time: 0,
    step: 0,
    precisions: [],
    bowlItems: [],
    target: null,
    counter: [],
    wrongCount: 0,
    act: null,
    transT: 0,
    flyingIng: null,
    capyMood: 'chill',
    streak: 0,
    maxStreak: 0,
    fever: 0,
    feverActive: false,
    feverTimer: 0,
    tipMeter: 1.0,
    tipsEarned: 0,
    lastTip: 0,
    score: 0,
    rushTimeLeft: 90,
    dishesServed: 0,
    finalStars: 0,
    particles: [],
    callouts: [],
    events: [],
  };
}

export function spawnSparkles(state, x, y, color = '#fde047', count = 12) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + ((i * 0.618) % 0.5);
    const spd = 70 + ((i * 37) % 140);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 40,
      color,
      size: 3 + (i % 4),
      life: 0.45 + (i % 4) * 0.1,
      maxLife: 0.8,
    });
  }
}

export function spawnCallout(state, x, y, key, color = '#4ade80', vars = null) {
  state.callouts.push({ x, y, key, vars, color, life: 1.0, maxLife: 1.0 });
}

export function drainEvents(state) {
  const ev = state.events;
  state.events = [];
  return ev;
}

function addFeverProgress(state, precision) {
  if (state.feverActive) {
    if (precision >= 92) {
      state.feverTimer = Math.min(FEVER_DURATION, state.feverTimer + 0.65);
    }
    return;
  }
  const base = precision >= 95 ? 30 : precision >= 80 ? 16 : 8;
  const gain = base * (state.chefDef?.feverRateMult || 1.0);
  state.fever = Math.min(FEVER_MAX, state.fever + gain);
  if (state.fever >= FEVER_MAX) {
    state.fever = 0;
    state.feverActive = true;
    state.feverTimer = FEVER_DURATION;
    state.events.push({ type: 'fever' });
    spawnCallout(state, 0.5, 0.3, 'feverActive', '#fde047');
  }
}

export function beginStep(state, rng = Math.random) {
  const st = state.recipe.steps[state.step];
  if (!st) {
    finishDish(state);
    return;
  }
  if (st.type === 'ing') {
    state.phase = 'ing';
    state.target = st.item;
    state.wrongCount = 0;
    state.capyMood = 'chill';
    const others = INGREDIENT_IDS.filter((id) => id !== st.item);
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    const items = [st.item, ...others.slice(0, 5)];
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    state.counter = items.map((id) => ({ id, wob: 0 }));
    state.act = null;
  } else {
    state.phase = 'act';
    state.act = createStation(st.kind, rng, {
      chefDef: state.chefDef,
      paceMult: state.recipe.paceMult || 1.0,
      feverActive: state.feverActive,
    });
    state.capyMood = 'busy';
  }
}

export function pickIngredient(state, id, srcX = 0.5, srcY = 0.8) {
  if (state.phase !== 'ing') return { ok: false };
  if (id === state.target) {
    const pts = Math.max(40, 100 - state.wrongCount * 20);
    state.precisions.push(pts);
    state.allPrecisions.push(pts);
    state.bowlItems.push(id);

    state.streak = state.wrongCount === 0 ? state.streak + 1 : 0;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;

    const feverMult = state.feverActive ? (state.chefDef?.feverMult || 2.0) : 1.0;
    const streakMult = state.streak >= 2 ? 1 + (state.chefDef?.streakBonus || 0) : 1.0;
    const awarded = Math.round(pts * feverMult * streakMult);
    state.score += awarded;

    addFeverProgress(state, pts);

    state.flyingIng = { id, sx: srcX, sy: srcY, t: 0, dur: 0.32 };
    state.capyMood = 'happy';
    state.step += 1;
    state.phase = 'trans';
    state.transT = 0.42;
    state.events.push({ type: 'correct', pts: awarded });
    spawnCallout(state, 0.5, 0.46, pts === 100 ? 'perfect' : 'good', '#4ade80');
    return { ok: true, precision: pts };
  }
  state.wrongCount += 1;
  state.streak = 0;
  state.tipMeter = Math.max(0, state.tipMeter - 0.22);
  state.capyMood = 'nervous';
  const cell = state.counter.find((c) => c.id === id);
  if (cell) cell.wob = 0.45;
  state.events.push({ type: 'buzz' });
  return { ok: false };
}

export function handleStationTap(state) {
  if (state.phase === 'intro') {
    beginStep(state);
    state.events.push({ type: 'tap' });
    return;
  }
  if (state.phase !== 'act' || !state.act) return;
  const act = state.act;
  if (act.kind === 'chop') {
    const res = triggerChop(act);
    if (!res) return;
    if (res.hit) {
      state.events.push({ type: 'chop' });
      spawnCallout(state, 0.5, 0.42, res.label, res.label === 'perfect' ? '#fde047' : '#4ade80');
      if (res.done) completeAction(state, res.precision);
    } else {
      state.tipMeter = Math.max(0, state.tipMeter - 0.14);
      state.events.push({ type: 'buzz' });
      spawnCallout(state, 0.5, 0.42, 'missChop', '#fb923c');
    }
  } else if (act.kind === 'fry') {
    const res = triggerFlip(act);
    if (!res || res.early) {
      if (res?.early) state.events.push({ type: 'tap' });
      return;
    }
    if (res.good) {
      state.events.push({ type: 'flip' });
      spawnCallout(state, 0.5, 0.42, res.label, res.label === 'perfect' ? '#fde047' : '#4ade80');
      if (res.done) completeAction(state, res.precision);
    } else if (res.burnt) {
      state.tipMeter = Math.max(0, state.tipMeter - 0.22);
      state.events.push({ type: 'buzz' });
      state.capyMood = 'nervous';
      spawnCallout(state, 0.5, 0.42, 'burnt', '#f87171');
      if (res.done) completeAction(state, res.precision);
    }
  } else if (act.kind === 'garnish') {
    const res = triggerGarnish(act);
    if (res?.done) {
      state.events.push({ type: 'garnish' });
      spawnCallout(state, 0.5, 0.42, res.label, '#fde047');
      completeAction(state, res.precision);
    }
  }
}

export function handleMixSwirl(state, dAngle) {
  if (state.phase !== 'act' || !state.act || state.act.kind !== 'mix') return;
  const res = applyMixDelta(state.act, dAngle);
  if (res?.done) {
    completeAction(state, res.precision);
  }
}

function completeAction(state, precision) {
  state.precisions.push(precision);
  state.allPrecisions.push(precision);
  const feverMult = state.feverActive ? (state.chefDef?.feverMult || 2.0) : 1.0;
  state.score += Math.round(precision * 2 * feverMult);
  addFeverProgress(state, precision);
  state.capyMood = 'happy';
  state.step += 1;
  state.phase = 'trans';
  state.transT = 0.55;
  state.events.push({ type: 'star' });
}

function finishDish(state) {
  const avg = state.precisions.length > 0
    ? state.precisions.reduce((a, b) => a + b, 0) / state.precisions.length
    : 70;
  const stars = avg >= 85 ? 3 : (avg >= 60 ? 2 : 1);
  state.finalStars = stars;
  state.capyMood = 'celebrate';
  state.events.push({ type: 'bell' });

  // Customer Patience Golden Tip Bonus!
  if (state.tipMeter >= 0.55) {
    const tipPts = Math.round(120 + state.tipMeter * 180);
    state.score += tipPts;
    state.tipsEarned += 1;
    state.lastTip = tipPts;
    state.events.push({ type: 'tip', pts: tipPts });
    spawnCallout(state, 0.22, 0.28, 'tipBonus', '#fde047', { n: tipPts });
  } else {
    state.lastTip = 0;
  }

  if (state.mode === 'rush') {
    state.dishesServed += 1;
    const addSec = 14 + (state.chefDef?.rushTimeBonus || 0);
    state.rushTimeLeft = Math.min(120, state.rushTimeLeft + addSec);
    state.score += stars * 150;
    spawnCallout(state, 0.5, 0.36, 'orderServed', '#fde047', { n: addSec });
    state.recipe = createRushOrder(state.dishesServed);
    state.step = 0;
    state.precisions = [];
    state.bowlItems = [];
    state.tipMeter = 1.0;
    state.phase = 'intro';
    state.transT = 0;
    return;
  }

  if (state.mode === 'vip') {
    state.coursesServed += 1;
    state.dishesServed = state.coursesServed;
    state.score += stars * 200;
    if (state.vipCourseIdx + 1 < VIP_COURSES.length) {
      state.vipCourseIdx += 1;
      state.recipe = VIP_COURSES[state.vipCourseIdx];
      state.step = 0;
      state.precisions = [];
      state.bowlItems = [];
      state.tipMeter = 1.0;
      state.phase = 'intro';
      state.transT = 0;
      spawnCallout(state, 0.5, 0.36, 'courseServed', '#2dd4bf');
      return;
    }
    const overallAvg = state.allPrecisions.length > 0
      ? state.allPrecisions.reduce((a, b) => a + b, 0) / state.allPrecisions.length
      : avg;
    state.chefGrade = computeChefGrade(overallAvg);
    state.phase = 'vipDone';
    state.events.push({
      type: 'vipComplete',
      score: state.score,
      courses: state.coursesServed,
      grade: state.chefGrade,
      tips: state.tipsEarned,
    });
    return;
  }

  const gradeAvg = state.allPrecisions.length > 0
    ? state.allPrecisions.reduce((a, b) => a + b, 0) / state.allPrecisions.length
    : avg;
  state.chefGrade = computeChefGrade(gradeAvg);
  state.phase = 'result';
  state.events.push({
    type: 'dishComplete',
    recipeIdx: state.recipe.idx,
    stars,
    score: state.score,
    grade: state.chefGrade,
    tip: state.lastTip,
  });
}

export function stepWorld(state, input = {}, dt = 1 / 60) {
  const cdt = Math.min(0.05, Math.max(0, dt));
  state.time += cdt;

  if (state.feverActive) {
    state.feverTimer = Math.max(0, state.feverTimer - cdt);
    if (state.feverTimer === 0) state.feverActive = false;
  }

  if (state.phase === 'ing' || state.phase === 'act') {
    state.tipMeter = Math.max(0.15, state.tipMeter - 0.016 * cdt);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * cdt;
    p.y += p.vy * cdt;
    p.vy += 260 * cdt;
    p.life -= cdt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.y -= 0.08 * cdt;
    c.life -= cdt;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }
  if (state.flyingIng) {
    state.flyingIng.t += cdt;
    if (state.flyingIng.t >= state.flyingIng.dur) state.flyingIng = null;
  }
  for (const c of state.counter) {
    if (c.wob > 0) c.wob = Math.max(0, c.wob - cdt);
  }

  if (state.mode === 'rush' && state.phase !== 'rushOver' && state.phase !== 'title') {
    state.rushTimeLeft = Math.max(0, state.rushTimeLeft - cdt);
    if (state.rushTimeLeft <= 0) {
      state.phase = 'rushOver';
      const overallAvg = state.allPrecisions.length > 0
        ? state.allPrecisions.reduce((a, b) => a + b, 0) / state.allPrecisions.length
        : 75;
      state.chefGrade = computeChefGrade(overallAvg);
      state.events.push({
        type: 'rushOver',
        score: state.score,
        dishes: state.dishesServed,
        grade: state.chefGrade,
      });
      return;
    }
  }

  if (state.phase === 'trans') {
    state.transT -= cdt;
    if (state.transT <= 0) beginStep(state);
    return;
  }

  if (state.phase === 'act' && state.act) {
    const res = stepStation(state.act, input, cdt);
    if (!res) return;
    if (res.sfx) state.events.push({ type: res.sfx });
    if (res.boilOver) {
      state.tipMeter = Math.max(0, state.tipMeter - 0.18);
      state.events.push({ type: 'buzz' });
      state.capyMood = 'nervous';
      spawnCallout(state, 0.5, 0.42, 'boilOver', '#fb923c');
    } else if (res.burnt) {
      state.tipMeter = Math.max(0, state.tipMeter - 0.22);
      state.events.push({ type: 'buzz' });
      state.capyMood = 'nervous';
      spawnCallout(state, 0.5, 0.42, 'burnt', '#f87171');
      if (res.done) completeAction(state, res.precision);
    } else if (res.done) {
      spawnCallout(state, 0.5, 0.42, res.precision >= 90 ? 'perfect' : 'good', '#4ade80');
      completeAction(state, res.precision);
    }
  }
}
