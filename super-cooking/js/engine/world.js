import { INGREDIENT_IDS } from '../data/ingredients.js';
import { createRushOrder, getRecipe } from '../data/recipes.js';
import { applyMixDelta, createStation, stepStation, triggerChop, triggerFlip, triggerGarnish } from './stations.js';

export function createSession(options = {}) {
  const mode = options.mode === 'rush' ? 'rush' : 'story';
  const recipe = mode === 'rush'
    ? createRushOrder(0, options.rng || Math.random)
    : getRecipe(options.recipeIdx || 0);

  return {
    mode,
    recipe,
    phase: 'intro', // 'title' | 'intro' | 'ing' | 'act' | 'trans' | 'result' | 'rushOver'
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
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const spd = 70 + Math.random() * 140;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 40,
      color,
      size: 3 + Math.random() * 4,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
    });
  }
}

export function spawnCallout(state, x, y, key, color = '#4ade80') {
  state.callouts.push({ x, y, key, color, life: 1.0, maxLife: 1.0 });
}

export function drainEvents(state) {
  const ev = state.events;
  state.events = [];
  return ev;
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
    state.act = createStation(st.kind, rng);
    state.capyMood = 'busy';
  }
}

export function pickIngredient(state, id, srcX = 0.5, srcY = 0.8) {
  if (state.phase !== 'ing') return { ok: false };
  if (id === state.target) {
    const pts = Math.max(40, 100 - state.wrongCount * 20);
    state.precisions.push(pts);
    state.bowlItems.push(id);
    state.score += pts;
    state.streak = state.wrongCount === 0 ? state.streak + 1 : 0;
    state.flyingIng = { id, sx: srcX, sy: srcY, t: 0, dur: 0.32 };
    state.capyMood = 'happy';
    state.step += 1;
    state.phase = 'trans';
    state.transT = 0.42;
    state.events.push({ type: 'correct', pts });
    spawnCallout(state, 0.5, 0.46, pts === 100 ? 'perfect' : 'good', '#4ade80');
    return { ok: true, precision: pts };
  }
  state.wrongCount += 1;
  state.streak = 0;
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
  state.score += precision * 2;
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

  if (state.mode === 'rush') {
    state.dishesServed += 1;
    state.rushTimeLeft = Math.min(120, state.rushTimeLeft + 14);
    state.score += stars * 150;
    spawnCallout(state, 0.5, 0.36, 'orderServed', '#fde047');
    state.recipe = createRushOrder(state.dishesServed);
    state.step = 0;
    state.precisions = [];
    state.bowlItems = [];
    state.phase = 'intro';
    state.transT = 0;
    return;
  }

  state.phase = 'result';
  state.events.push({ type: 'dishComplete', recipeIdx: state.recipe.idx, stars, score: state.score });
}

export function stepWorld(state, input = {}, dt = 1 / 60) {
  const cdt = Math.min(0.05, Math.max(0, dt));
  state.time += cdt;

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
      state.events.push({ type: 'rushOver', score: state.score, dishes: state.dishesServed });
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
      state.events.push({ type: 'buzz' });
      state.capyMood = 'nervous';
      spawnCallout(state, 0.5, 0.42, 'boilOver', '#fb923c');
    } else if (res.burnt) {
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
