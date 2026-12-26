// 8-directional A* pathfinding with integer HOMM2-style terrain costs,
// road bonuses, Pathfinding skill reduction, and turn-segmented breadcrumbs.

import { TERRAINS } from '../data/maps.js';
import { SKILLS } from '../data/skills.js';
import { getHeroMaxMove, getHeroAt, getObjectAt } from './state.js';
import { getSkillLevel } from './state.js';

const DIRS_8 = [
  [1, 0, false],
  [-1, 0, false],
  [0, 1, false],
  [0, -1, false],
  [1, 1, true],
  [1, -1, true],
  [-1, 1, true],
  [-1, -1, true],
];

export function getStepCost(terrainId, isDiagonal, hero = null) {
  const def = TERRAINS[terrainId];
  if (!def || !def.passable) return Infinity;
  let baseCost = def.cost;
  if (def.rough && hero) {
    const pfLvl = getSkillLevel(hero, 'pathfinding');
    if (pfLvl > 0) {
      const reduction = SKILLS.pathfinding.values[pfLvl - 1];
      const penalty = Math.max(0, baseCost - 100);
      baseCost = Math.round(100 + penalty * (1 - reduction));
    }
  }
  return isDiagonal ? Math.round(baseCost * 1.41) : baseCost;
}

function heuristic(ax, ay, bx, by) {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  // Minimum cost tile is cobbleRoad (50)
  const minStraight = Math.min(dx, dy);
  const rem = Math.max(dx, dy) - minStraight;
  return (minStraight * 70) + (rem * 50);
}

export function isTileBlockingTraversal(state, hero, x, y) {
  const obj = getObjectAt(state, x, y);
  if (obj) {
    // Allow stepping through/onto own castle entrance, not through castles/monsters/objects
    if (obj.type !== 'portal') return true;
  }
  const other = getHeroAt(state, x, y);
  if (other && other.id !== hero.id) return true;
  return false;
}

export function findPath(state, hero, targetX, targetY) {
  const { width: w, height: h, tiles } = state.map;
  if (targetX < 0 || targetY < 0 || targetX >= w || targetY >= h) {
    return { reachable: false, steps: [] };
  }
  if (hero.x === targetX && hero.y === targetY) {
    return { reachable: true, steps: [] };
  }
  if (!TERRAINS[tiles[targetY][targetX]].passable) {
    return { reachable: false, steps: [] };
  }

  const key = (x, y) => y * w + x;
  const startK = key(hero.x, hero.y);
  const goalK = key(targetX, targetY);

  const gScore = new Float64Array(w * h);
  gScore.fill(Infinity);
  gScore[startK] = 0;

  const cameFrom = new Int32Array(w * h);
  cameFrom.fill(-1);

  const closed = new Uint8Array(w * h);
  const open = [{ k: startK, x: hero.x, y: hero.y, f: heuristic(hero.x, hero.y, targetX, targetY) }];

  let found = false;
  while (open.length > 0) {
    // Extract lowest f
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    if (cur.k === goalK) {
      found = true;
      break;
    }
    if (closed[cur.k]) continue;
    closed[cur.k] = 1;

    for (const [dx, dy, isDiag] of DIRS_8) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nk = key(nx, ny);
      if (closed[nk]) continue;

      const tId = tiles[ny][nx];
      if (!TERRAINS[tId].passable) continue;

      // Prevent diagonal corner-cutting across two impassable tiles
      if (isDiag) {
        const adjA = TERRAINS[tiles[cur.y][nx]].passable;
        const adjB = TERRAINS[tiles[ny][cur.x]].passable;
        if (!adjA && !adjB) continue;
      }

      // Block traversal through occupied tiles, except allow stepping onto the final goal tile
      if (nk !== goalK && isTileBlockingTraversal(state, hero, nx, ny)) {
        continue;
      }

      const stepCost = getStepCost(tId, isDiag, hero);
      const tentativeG = gScore[cur.k] + stepCost;
      if (tentativeG < gScore[nk]) {
        cameFrom[nk] = cur.k;
        gScore[nk] = tentativeG;
        open.push({
          k: nk,
          x: nx,
          y: ny,
          f: tentativeG + heuristic(nx, ny, targetX, targetY),
        });
      }
    }
  }

  if (!found) {
    return { reachable: false, steps: [] };
  }

  const raw = [];
  let curK = goalK;
  while (curK !== startK && curK !== -1) {
    const x = curK % w;
    const y = Math.floor(curK / w);
    raw.push({ x, y, totalCost: gScore[curK] });
    curK = cameFrom[curK];
  }
  raw.reverse();

  let prevCost = 0;
  const steps = raw.map(s => {
    const cost = s.totalCost - prevCost;
    prevCost = s.totalCost;
    return { x: s.x, y: s.y, cost, totalCost: s.totalCost, turnIndex: 0 };
  });

  annotatePathTurns(steps, hero);
  return { reachable: true, steps };
}

export function annotatePathTurns(steps, hero, totalWeeks = 1) {
  let remMove = Math.max(0, hero.movePoints);
  const maxMove = getHeroMaxMove(hero, totalWeeks);
  let turnIndex = 0;
  for (const step of steps) {
    if (step.cost <= remMove) {
      remMove -= step.cost;
    } else if (turnIndex === 0 && step.totalCost <= hero.movePoints && remMove > 0) {
      remMove -= step.cost;
    } else {
      turnIndex += 1;
      remMove = Math.max(0, maxMove - step.cost);
    }
    step.turnIndex = turnIndex;
  }
  return steps;
}
