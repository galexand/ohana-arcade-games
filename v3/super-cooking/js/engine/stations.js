export function createStation(kind, rng = Math.random, opts = {}) {
  const chefDef = opts.chefDef || null;
  const paceMult = opts.paceMult || 1.0;
  const feverActive = Boolean(opts.feverActive);
  const zoneBonus = (chefDef?.zoneBonus || 0) + (feverActive ? 0.035 : 0);
  const chopBonus = (chefDef?.chopBonus || 0) + (feverActive ? 0.03 : 0);
  const speedMult = chefDef?.speedMult || 1.0;

  if (kind === 'chop') {
    return {
      kind: 'chop',
      cutsDone: 0,
      cutsTotal: 4,
      targets: [0.22, 0.40, 0.58, 0.76],
      cursor: 0.1,
      dir: 1,
      speed: 0.78 * paceMult,
      chopBonus,
      chopAnim: 0,
      scores: [],
      resolved: false,
      missFlash: 0,
    };
  }
  if (kind === 'mix') {
    return {
      kind: 'mix',
      progress: 0,
      spoonRot: 0,
      spoonVel: 0,
      speedMult,
      sweetSamples: 0,
      totalSamples: 0,
      resolved: false,
      swirlTick: 0,
    };
  }
  if (kind === 'boil') {
    const center = 0.46 + (rng() - 0.5) * 0.22;
    const half = Math.min(0.24, 0.14 + zoneBonus);
    return {
      kind: 'boil',
      temp: 0.22,
      zoneMin: Math.max(0.14, center - half),
      zoneMax: Math.min(0.86, center + half),
      speedMult,
      simmerProgress: 0,
      foamTimer: 0,
      boilOvers: 0,
      burnerOn: false,
      bubbleTick: 0,
      resolved: false,
    };
  }
  if (kind === 'fry') {
    return {
      kind: 'fry',
      side: 0,
      heat: 0,
      rate: 0.19 * paceMult,
      zoneMin: Math.max(0.38, 0.48 - zoneBonus),
      zoneMax: Math.min(0.86, 0.78 + zoneBonus),
      flipAnim: 0,
      smokeTimer: 0,
      burns: 0,
      scores: [],
      sizzleTick: 0,
      resolved: false,
    };
  }
  return {
    kind: 'garnish',
    t: 0,
    pos: 0.5,
    paceMult,
    chopBonus,
    resolved: false,
    dropAnim: 0,
    placedPos: 0.5,
  };
}

export function triggerChop(act) {
  if (act.kind !== 'chop' || act.resolved) return null;
  const target = act.targets[act.cutsDone];
  const dist = Math.abs(act.cursor - target);
  const bonus = act.chopBonus || 0;
  act.chopAnim = 1.0;

  if (dist <= 0.19 + bonus) {
    const pts = dist <= 0.08 + bonus * 0.7 ? 100 : 78;
    act.scores.push(pts);
    act.cutsDone += 1;
    if (act.cutsDone >= act.cutsTotal) {
      act.resolved = true;
      const avg = Math.round(act.scores.reduce((a, b) => a + b, 0) / act.scores.length);
      return { hit: true, done: true, precision: avg, label: pts === 100 ? 'perfect' : 'good' };
    }
    return { hit: true, done: false, precision: pts, label: pts === 100 ? 'perfect' : 'good' };
  }
  act.missFlash = 0.35;
  return { hit: false, done: false, precision: 0, label: 'missChop' };
}

export function applyMixDelta(act, dAngle) {
  if (act.kind !== 'mix' || act.resolved) return null;
  const amt = Math.min(0.65, Math.abs(dAngle));
  if (amt < 0.004) return null;
  const sm = act.speedMult || 1.0;
  act.spoonVel = Math.min(10, act.spoonVel + amt * 9 * sm);
  act.spoonRot += dAngle;
  act.progress = Math.min(100, act.progress + amt * 22 * sm);
  act.totalSamples += 1;
  if (amt >= 0.03 && amt <= 0.38) act.sweetSamples += 1;
  if (act.progress >= 100) {
    act.resolved = true;
    const ratio = act.totalSamples > 0 ? act.sweetSamples / act.totalSamples : 0.8;
    return { done: true, precision: Math.round(62 + ratio * 38) };
  }
  return { done: false };
}

export function triggerFlip(act) {
  if (act.kind !== 'fry' || act.resolved || act.smokeTimer > 0) return null;
  const h = act.heat;
  if (h < Math.min(0.42, act.zoneMin - 0.04)) return { early: true, done: false };

  act.flipAnim = 1.0;
  if (h >= act.zoneMin && h <= act.zoneMax) {
    const center = (act.zoneMin + act.zoneMax) * 0.5;
    const closeness = 1 - Math.abs(h - center) / ((act.zoneMax - act.zoneMin) * 0.5);
    const pts = Math.round(75 + closeness * 25);
    act.scores.push(pts);
    act.side += 1;
    act.heat = 0;
    if (act.side >= 2) {
      act.resolved = true;
      const avg = Math.round(act.scores.reduce((a, b) => a + b, 0) / act.scores.length);
      return { good: true, done: true, precision: avg, label: pts >= 92 ? 'perfect' : 'good' };
    }
    return { good: true, done: false, precision: pts, label: pts >= 92 ? 'perfect' : 'good' };
  }

  // Burnt!
  act.smokeTimer = 0.9;
  act.burns += 1;
  act.heat = 0;
  act.rate = Math.max(0.125, act.rate * 0.78);
  if (act.burns >= 2) {
    act.scores.push(55);
    act.side += 1;
    if (act.side >= 2) {
      act.resolved = true;
      const avg = Math.round(act.scores.reduce((a, b) => a + b, 0) / act.scores.length);
      return { burnt: true, done: true, precision: avg, label: 'burnt' };
    }
  }
  return { burnt: true, done: false, label: 'burnt' };
}

export function triggerGarnish(act) {
  if (act.kind !== 'garnish' || act.resolved) return null;
  act.resolved = true;
  act.dropAnim = 1.0;
  act.placedPos = act.pos;
  const bonus = act.chopBonus || 0;
  const dist = Math.abs(act.pos - 0.5);
  const pts = dist <= 0.08 + bonus * 0.7 ? 100 : (dist <= 0.19 + bonus ? 84 : 68);
  return { done: true, precision: pts, label: pts === 100 ? 'perfect' : 'good' };
}

export function stepStation(act, input, dt) {
  if (!act || act.resolved) return null;

  if (act.kind === 'chop') {
    act.chopAnim = Math.max(0, act.chopAnim - dt * 5);
    act.missFlash = Math.max(0, act.missFlash - dt);
    act.cursor += act.dir * act.speed * dt;
    if (act.cursor >= 0.9) { act.cursor = 0.9; act.dir = -1; }
    if (act.cursor <= 0.1) { act.cursor = 0.1; act.dir = 1; }
    return null;
  }

  if (act.kind === 'mix') {
    const sm = act.speedMult || 1.0;
    if (input.holdAction) {
      act.spoonVel = Math.min(8.5 * sm, act.spoonVel + dt * 22 * sm);
      act.progress = Math.min(100, act.progress + dt * 44 * sm);
      act.totalSamples += dt * 60;
      act.sweetSamples += 0.92 * dt * 60;
      act.swirlTick -= dt;
      if (act.swirlTick <= 0) { act.swirlTick = 0.18; return { sfx: 'swirl' }; }
    } else {
      act.spoonVel *= Math.exp(-5.5 * dt);
    }
    act.spoonRot += act.spoonVel * dt;
    if (act.progress >= 100) {
      act.resolved = true;
      const ratio = act.totalSamples > 0 ? Math.min(1, act.sweetSamples / act.totalSamples) : 0.85;
      return { done: true, precision: Math.round(62 + ratio * 38) };
    }
    return null;
  }

  if (act.kind === 'boil') {
    const sm = act.speedMult || 1.0;
    if (act.foamTimer > 0) {
      act.foamTimer = Math.max(0, act.foamTimer - dt);
      act.temp = Math.max(0.25, act.temp - dt * 0.55);
      return null;
    }
    act.burnerOn = Boolean(input.holdAction);
    if (act.burnerOn) act.temp = Math.min(1.0, act.temp + 0.52 * dt);
    else act.temp = Math.max(0.05, act.temp - 0.34 * dt);

    const inZone = act.temp >= act.zoneMin && act.temp <= act.zoneMax;
    if (inZone) {
      act.simmerProgress = Math.min(100, act.simmerProgress + 46 * sm * dt);
    } else {
      act.simmerProgress = Math.max(0, act.simmerProgress - 8 * dt);
    }

    if (act.temp >= 0.97) {
      act.boilOvers += 1;
      act.foamTimer = 0.85;
      const center = (act.zoneMin + act.zoneMax) * 0.5;
      const newHalf = Math.min(0.28, (act.zoneMax - act.zoneMin) * 0.5 + 0.055);
      act.zoneMin = Math.max(0.14, center - newHalf);
      act.zoneMax = Math.min(0.86, center + newHalf);
      return { boilOver: true };
    }

    if (act.simmerProgress >= 100) {
      act.resolved = true;
      const pts = Math.max(60, 100 - act.boilOvers * 18);
      return { done: true, precision: pts };
    }

    act.bubbleTick -= dt;
    if (act.bubbleTick <= 0) {
      act.bubbleTick = inZone ? 0.24 : 0.48;
      return { sfx: 'bubble' };
    }
    return null;
  }

  if (act.kind === 'fry') {
    act.flipAnim = Math.max(0, act.flipAnim - dt * 2.8);
    if (act.smokeTimer > 0) {
      act.smokeTimer = Math.max(0, act.smokeTimer - dt);
      return null;
    }
    act.heat = Math.min(1.0, act.heat + act.rate * dt);
    if (act.heat >= 0.94) {
      return triggerFlip(act);
    }
    act.sizzleTick -= dt;
    if (act.sizzleTick <= 0 && act.heat > 0.2) {
      act.sizzleTick = 0.35;
      return { sfx: 'sizzle' };
    }
    return null;
  }

  if (act.kind === 'garnish') {
    act.t += dt;
    act.pos = 0.5 + Math.sin(act.t * 2.4 * (act.paceMult || 1.0)) * 0.42;
    return null;
  }

  return null;
}
