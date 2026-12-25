// Full-bleed responsive tactical 11x9 hex combat screen controller.

import { t } from '../i18n.js';
import { getSpellDef } from '../data/spells.js';
import { pixelToHex, hexKey, hexDistance } from '../engine/hex.js';
import {
  getActiveStack,
  getStackAtHex,
  getDeadStackAtHex,
  getStackById,
  getStackReachable,
  canStackShoot,
  getEffectiveAttack,
  getEffectiveDefense,
  getEffectiveSpeed,
  performMove,
  performMeleeAttack,
  performRangedAttack,
  performWait,
  performDefend,
  canCastCombatSpell,
  castCombatSpell,
  getSurrenderCost,
  performFlee,
  performSurrender,
  stepCombatAi,
  applyCombatOutcomeToGame,
} from '../engine/combat.js';
import { getHeroMaxMana } from '../engine/state.js';
import { computeCombatLayout, renderCombatScene } from '../render/combatRenderer.js';
import { renderMiniPortraitCanvas } from '../render/portraits.js';
import { closeModal } from './modals.js';

let activeCombat = null;

export function isCombatOpen() {
  return activeCombat !== null;
}

function drainEventsToFx(ac) {
  while (ac.combat.events.length > 0) {
    const ev = ac.combat.events.shift();
    ac.activeFx.push({ ...ev, t: 0, dur: ev.type === 'projectile' ? 0.34 : (ev.type === 'burst' ? 0.45 : 0.9) });
  }
}

export function renderActiveCombatFrame(nowMs) {
  if (!activeCombat) return;
  const ac = activeCombat;
  const dt = Math.min(0.05, (nowMs - ac.lastNow) * 0.001);
  ac.lastNow = nowMs;

  // Update transient VFX
  for (let i = ac.activeFx.length - 1; i >= 0; i--) {
    ac.activeFx[i].t += dt;
    if (ac.activeFx[i].t >= ac.activeFx[i].dur) ac.activeFx.splice(i, 1);
  }

  const canvas = ac.overlay.querySelector('#combatCanvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ac.layout = computeCombatLayout(w, h);
  renderCombatScene(ctx, ac.combat, ac.layout, {
    aimingSpell: ac.aimingSpell,
    hoverHex: ac.hoverHex,
    activeFx: ac.activeFx,
  }, nowMs);
  ctx.restore();
}

export function closeCombatScreen() {
  if (!activeCombat) return;
  clearTimeout(activeCombat.aiTimer);
  if (activeCombat.keyHandler) window.removeEventListener('keydown', activeCombat.keyHandler);
  const ov = activeCombat.overlay;
  activeCombat.callbacks.onCloseScene?.();
  activeCombat = null;
  closeModal(ov);
}

export function openCombatScreen(overlay, gameState, combat, context, callbacks = {}) {
  const keyHandler = (e) => {
    if (!activeCombat || activeCombat.combat.status !== 'active' || isCurrentStackAI(activeCombat)) return;
    if (e.code === 'Escape') {
      if (activeCombat.aimingSpell || activeCombat.spellPickerOpen || activeCombat.inspectedStack) {
        activeCombat.aimingSpell = null;
        activeCombat.spellPickerOpen = false;
        activeCombat.inspectedStack = null;
        renderCombatDom();
      }
      return;
    }
    const active = getActiveStack(activeCombat.combat);
    if (!active) return;
    if (e.code === 'KeyW' && !active.waited) {
      performWait(activeCombat.combat, active);
      activeCombat.callbacks.onClick?.();
      renderCombatDom();
      maybeScheduleAiStep();
    } else if (e.code === 'KeyD') {
      performDefend(activeCombat.combat, active);
      drainEventsToFx(activeCombat);
      activeCombat.callbacks.onClick?.();
      renderCombatDom();
      maybeScheduleAiStep();
    } else if (e.code === 'KeyS') {
      activeCombat.spellPickerOpen = !activeCombat.spellPickerOpen;
      activeCombat.aimingSpell = null;
      activeCombat.callbacks.onClick?.();
      renderCombatDom();
    } else if (e.code === 'KeyA') {
      activeCombat.combat.autoBattle = !activeCombat.combat.autoBattle;
      activeCombat.callbacks.onClick?.();
      renderCombatDom();
      maybeScheduleAiStep();
    }
  };
  window.addEventListener('keydown', keyHandler);

  activeCombat = {
    overlay,
    gameState,
    combat,
    context,
    callbacks,
    keyHandler,
    layout: null,
    hoverHex: null,
    aimingSpell: null,
    spellPickerOpen: false,
    inspectedStack: null,
    logExpanded: false,
    activeFx: [],
    lastNow: performance.now(),
    aiTimer: null,
  };
  callbacks.onOpenScene?.();
  renderCombatDom();
  maybeScheduleAiStep();
}

function isCurrentStackAI(ac) {
  const active = getActiveStack(ac.combat);
  if (!active) return false;
  if (ac.combat.autoBattle) return true;
  return active.side === 'attacker' ? ac.combat.attackerIsAI : ac.combat.defenderIsAI;
}

function maybeScheduleAiStep() {
  if (!activeCombat) return;
  const ac = activeCombat;
  clearTimeout(ac.aiTimer);
  if (ac.combat.status !== 'active') return;
  if (!isCurrentStackAI(ac)) return;

  ac.aiTimer = setTimeout(() => {
    if (!activeCombat || activeCombat !== ac) return;
    if (ac.combat.status !== 'active' || !isCurrentStackAI(ac)) return;
    const stepRes = stepCombatAi(ac.combat);
    drainEventsToFx(ac);
    const actType = stepRes?.act?.type;
    if (stepRes?.act?.castSpell) ac.callbacks.onSpell?.(stepRes.act.castSpell);
    if (actType === 'shoot') ac.callbacks.onShoot?.();
    else if (actType === 'melee') ac.callbacks.onHit?.();
    else if (actType === 'spell') ac.callbacks.onSpell?.(stepRes.act.spellId);
    else if (actType === 'move') ac.callbacks.onStep?.();
    renderCombatDom();
    maybeScheduleAiStep();
  }, 360);
}

function renderSpellPickerHtml(ac) {
  const active = getActiveStack(ac.combat);
  const side = active ? active.side : 'attacker';
  const hero = side === 'attacker' ? ac.combat.attackerHero : ac.combat.defenderHero;
  if (!hero) return '';
  const spells = hero.spells.map(id => getSpellDef(id)).filter(s => s && s.school === 'combat');
  return `
    <div class="combat-spell-drawer">
      <div class="combat-spell-head">
        <strong>🔮 ${t('spellsLabel')} (${hero.mana}/${getHeroMaxMana(hero)})</strong>
        <button type="button" class="mini-icon-btn" id="cmbSpellClose">✕</button>
      </div>
      <div class="combat-spell-list">
        ${spells.length ? spells.map(sp => {
          const ok = canCastCombatSpell(ac.combat, side, sp.id).ok;
          return `
            <button type="button" class="spell-chip ${ok ? '' : 'disabled'}" data-cast-spell="${sp.id}" ${ok ? '' : 'disabled'}>
              ${sp.icon} ${t(`spell_${sp.id}`)} <small>(${sp.mana})</small>
            </button>
          `;
        }).join('') : `<span class="info-tag">${t('noneYet')}</span>`}
      </div>
    </div>
  `;
}

export function getCombatResultSummary(c) {
  if (c.status === 'fled') {
    return { outcome: 'neutral', title: t('combatFled'), subtitle: '', showXp: false };
  }
  if (c.status === 'surrendered') {
    return { outcome: 'neutral', title: t('combatSurrendered'), subtitle: '', showXp: false };
  }

  const atkName = c.attackerHero ? t(`hero_${c.attackerHero.defId}`) : t('attacker');
  const defHeroName = c.defenderHero ? t(`hero_${c.defenderHero.defId}`) : '';
  const defCastleName = c.defenderCastle ? t(c.defenderCastle.nameKey) : '';

  const isHumanVsAI = Boolean(c.attackerIsAI) !== Boolean(c.defenderIsAI);
  if (isHumanVsAI) {
    const humanSide = !c.attackerIsAI ? 'attacker' : 'defender';
    const humanWon = (humanSide === 'attacker' && c.status === 'attackerWin')
      || (humanSide === 'defender' && c.status === 'defenderWin');
    if (humanWon) {
      return {
        outcome: 'victory',
        title: `🏆 ${t('combatVictory')}`,
        subtitle: humanSide === 'defender'
          ? t('combatDefendedWin', { enemy: atkName })
          : t('combatAttackedWin', { hero: atkName }),
        showXp: Boolean((humanSide === 'attacker' && c.attackerHero) || (humanSide === 'defender' && c.defenderHero)),
      };
    }
    let subtitle = t('combatLostHero', { hero: atkName });
    if (humanSide === 'defender') {
      if (defHeroName && defCastleName) {
        subtitle = t('combatLostHeroAndCastle', { hero: defHeroName, castle: defCastleName });
      } else if (defHeroName) {
        subtitle = t('combatLostHero', { hero: defHeroName });
      } else if (defCastleName) {
        subtitle = t('combatLostCastle', { castle: defCastleName });
      }
    }
    return {
      outcome: 'defeat',
      title: `💀 ${t('combatDefeat')}`,
      subtitle,
      showXp: false,
    };
  }

  if (!c.attackerIsAI && !c.defenderIsAI) {
    const winnerName = c.status === 'attackerWin' ? atkName : (defHeroName || defCastleName || t('defenders'));
    return {
      outcome: 'victory',
      title: `🏆 ${t('combatHotseatWin', { winner: winnerName })}`,
      subtitle: '',
      showXp: true,
    };
  }

  return {
    outcome: c.status === 'attackerWin' ? 'victory' : 'defeat',
    title: c.status === 'attackerWin' ? `🏆 ${t('combatVictory')}` : `💀 ${t('combatDefeat')}`,
    subtitle: '',
    showXp: false,
  };
}

function renderEndOverlayHtml(ac) {
  const c = ac.combat;
  if (c.status === 'active') return '';
  const summary = getCombatResultSummary(c);

  return `
    <div class="combat-end-overlay">
      <div class="combat-end-card is-${summary.outcome}">
        <h2>${summary.title}</h2>
        ${summary.subtitle ? `<p class="combat-end-sub">${summary.subtitle}</p>` : ''}
        ${summary.showXp && c.xpEarned > 0 ? `<p class="combat-end-xp">+${c.xpEarned} XP</p>` : ''}
        <button type="button" class="panel-btn btn-gold" id="cmbContinueBtn">${t('combatContinue')}</button>
      </div>
    </div>
  `;
}

function getHumanActingSide(ac) {
  const c = ac.combat;
  const active = getActiveStack(c);
  if (active && !(active.side === 'attacker' ? c.attackerIsAI : c.defenderIsAI)) return active.side;
  if (!c.attackerIsAI) return 'attacker';
  if (!c.defenderIsAI) return 'defender';
  return 'attacker';
}

function renderInspectorHtml(ac) {
  const st = ac.inspectedStack;
  if (!st) return '';
  const c = ac.combat;
  const atk = getEffectiveAttack(c, st);
  const def = getEffectiveDefense(c, st);
  const spd = getEffectiveSpeed(st, c);
  const traits = (st.def.traits || []).map(tr => `<span class="info-tag">${t(`trait_${tr}`)}</span>`).join('');
  const buffs = Object.entries(st.buffs || {})
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `<span class="info-tag">${k} (${v})</span>`).join('');
  return `
    <div class="combat-spell-drawer" style="max-width:300px;right:10px;left:auto;">
      <div class="combat-spell-head">
        <strong>ℹ️ ${t(`unit_${st.def.id}`)} (${st.qty}/${st.startQty})</strong>
        <button type="button" class="mini-icon-btn" id="cmbInspectClose">✕</button>
      </div>
      <div style="font-size:12px;line-height:1.5;color:#e2e8f0;margin-bottom:6px;">
        ATK ${atk} · DEF ${def} · DMG ${st.def.minDmg}–${st.def.maxDmg}<br>
        HP ${st.hpTop}/${st.def.hp} · SPD ${spd}${st.def.ranged ? ` · AMMO ${st.ammo}` : ''}
      </div>
      ${traits ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px;">${traits}</div>` : ''}
      ${buffs ? `<div style="display:flex;flex-wrap:wrap;gap:4px;">${buffs}</div>` : ''}
    </div>
  `;
}

function renderCombatDom() {
  if (!activeCombat) return;
  const ac = activeCombat;
  const c = ac.combat;
  const active = getActiveStack(c);
  const humanSide = getHumanActingSide(ac);
  const canWait = Boolean(active && !active.waited && c.status === 'active' && !isCurrentStackAI(ac));
  const canAct = Boolean(active && c.status === 'active' && !isCurrentStackAI(ac));
  const canFlee = c.status === 'active' && !(humanSide === 'defender' && c.defenderCastle);
  const surrenderCost = getSurrenderCost(c, humanSide);
  const atk = c.attackerHero;
  const def = c.defenderHero;
  const latestLog = c.log[0];
  const logText = latestLog ? t(latestLog.key, latestLog.params) : t('combatReady');
  const historyHtml = ac.logExpanded
    ? `<div style="font-size:11px;color:#cbd5e1;max-height:76px;overflow-y:auto;padding:4px 8px;background:rgba(15,23,42,0.85);border-radius:8px;margin-bottom:4px;">
        ${c.log.slice(0, 6).map(l => `<div>• R${l.round}: ${t(l.key, l.params)}</div>`).join('')}
       </div>`
    : '';

  const queueHtml = c.turnQueue.slice(0, 7).map((id, i) => {
    const st = getStackById(c, id);
    if (!st || st.qty <= 0) return '';
    return `<span class="q-chip ${st.side} ${i === 0 ? 'now' : ''}">${st.qty}× ${t(`unit_${st.def.id}`)}</span>`;
  }).join('');

  ac.overlay.classList.remove('hidden');
  ac.overlay.innerHTML = `
    <div class="combat-shell">
      <div class="combat-top">
        <div class="cmb-side">
          <canvas width="40" height="40" id="cmbAtkPort"></canvas>
          <div>
            <strong>${atk ? t(`hero_${atk.defId}`) : t('attacker')}</strong>
            <small>${atk ? `🔮 ${atk.mana}/${getHeroMaxMana(atk)}` : ''}</small>
          </div>
        </div>
        <div class="cmb-center">
          <span class="cmb-round">${t('roundLabel', { n: c.round })}${c.siege ? ' · 🏰' : ''}</span>
          <div class="turn-queue">${queueHtml}</div>
        </div>
        <div class="cmb-side right">
          <div>
            <strong>${def ? t(`hero_${def.defId}`) : (c.defenderCastle ? t(c.defenderCastle.nameKey) : t('defenders'))}</strong>
            <small>${def ? `🔮 ${def.mana}/${getHeroMaxMana(def)}` : ''}</small>
          </div>
          ${def ? `<canvas width="40" height="40" id="cmbDefPort"></canvas>` : ''}
        </div>
      </div>

      <div class="combat-canvas-wrap">
        <canvas id="combatCanvas"></canvas>
        ${ac.aimingSpell ? `
          <div class="aim-banner">
            ${ac.aimingSpell.icon} ${t('aimingSpellMsg', { name: t(`spell_${ac.aimingSpell.id}`) })}
            <button type="button" class="mini-pill" id="cmbCancelAim">${t('cancel')}</button>
          </div>
        ` : ''}
        ${ac.spellPickerOpen ? renderSpellPickerHtml(ac) : ''}
        ${ac.inspectedStack ? renderInspectorHtml(ac) : ''}
        ${renderEndOverlayHtml(ac)}
      </div>

      <div class="combat-bottom">
        ${historyHtml}
        <div class="combat-log-line" id="cmbLogToggle" style="cursor:pointer" title="${t('logToggle')}">${logText} ▾</div>
        <div class="combat-controls">
          <button type="button" class="hud-btn btn-accent" id="cmbSpellBtn" ${!canAct ? 'disabled' : ''}>🔮 <span class="btn-label">${t('spellsBtn')}</span></button>
          <button type="button" class="hud-btn" id="cmbWaitBtn" ${!canWait ? 'disabled' : ''}>⏳ <span class="btn-label">${t('waitBtn')}</span></button>
          <button type="button" class="hud-btn" id="cmbDefendBtn" ${!canAct ? 'disabled' : ''}>🛡️ <span class="btn-label">${t('defendBtn')}</span></button>
          <button type="button" class="hud-btn" id="cmbInspectBtn" ${!active ? 'disabled' : ''}>ℹ️</button>
          <button type="button" class="hud-btn ${c.autoBattle ? 'btn-move' : ''}" id="cmbAutoBtn">🤖 <span class="btn-label">${t('autoBtn')}</span></button>
          <button type="button" class="hud-btn btn-red" id="cmbFleeBtn" ${!canFlee ? 'disabled' : ''} title="${humanSide === 'defender' && c.defenderCastle ? t('cannotFleeCastle') : ''}">🏃 <span class="btn-label">${t('fleeBtn')}</span></button>
          <button type="button" class="hud-btn" id="cmbSurrenderBtn" ${c.status !== 'active' ? 'disabled' : ''} title="${surrenderCost}🪙">🏳️ <span class="btn-label">${t('surrenderBtn')} (${surrenderCost})</span></button>
        </div>
      </div>
    </div>
  `;

  if (atk) renderMiniPortraitCanvas(ac.overlay.querySelector('#cmbAtkPort'), atk.portrait);
  if (def) renderMiniPortraitCanvas(ac.overlay.querySelector('#cmbDefPort'), def.portrait);

  const canvas = ac.overlay.querySelector('#combatCanvas');
  canvas.addEventListener('pointermove', (e) => {
    if (!ac.layout) return;
    const rect = canvas.getBoundingClientRect();
    ac.hoverHex = pixelToHex(e.clientX - rect.left, e.clientY - rect.top, ac.layout.radius, ac.layout.originX, ac.layout.originY);
  });
  canvas.addEventListener('pointerleave', () => { ac.hoverHex = null; });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (!ac.layout) return;
    const rect = canvas.getBoundingClientRect();
    const hex = pixelToHex(e.clientX - rect.left, e.clientY - rect.top, ac.layout.radius, ac.layout.originX, ac.layout.originY);
    if (!hex) return;
    const st = getStackAtHex(ac.combat, hex.col, hex.row);
    if (st) {
      ac.inspectedStack = st;
      renderCombatDom();
    }
  });
  ac.overlay.querySelector('#cmbInspectBtn')?.addEventListener('click', () => {
    if (!active) return;
    ac.inspectedStack = ac.inspectedStack?.id === active.id ? null : active;
    renderCombatDom();
  });
  ac.overlay.querySelector('#cmbInspectClose')?.addEventListener('click', () => {
    ac.inspectedStack = null;
    renderCombatDom();
  });
  ac.overlay.querySelector('#cmbLogToggle')?.addEventListener('click', () => {
    ac.logExpanded = !ac.logExpanded;
    renderCombatDom();
  });
  canvas.addEventListener('click', (e) => {
    if (!ac.layout || ac.combat.status !== 'active' || isCurrentStackAI(ac)) return;
    const rect = canvas.getBoundingClientRect();
    const hex = pixelToHex(e.clientX - rect.left, e.clientY - rect.top, ac.layout.radius, ac.layout.originX, ac.layout.originY);
    if (!hex) return;
    handleHexClick(ac, hex);
  });

  ac.overlay.querySelector('#cmbSpellBtn')?.addEventListener('click', () => {
    ac.spellPickerOpen = !ac.spellPickerOpen;
    ac.aimingSpell = null;
    ac.callbacks.onClick?.();
    renderCombatDom();
  });
  ac.overlay.querySelector('#cmbSpellClose')?.addEventListener('click', () => {
    ac.spellPickerOpen = false;
    renderCombatDom();
  });
  ac.overlay.querySelector('#cmbCancelAim')?.addEventListener('click', () => {
    ac.aimingSpell = null;
    renderCombatDom();
  });
  ac.overlay.querySelectorAll('[data-cast-spell]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sp = getSpellDef(btn.dataset.castSpell);
      if (!sp) return;
      ac.spellPickerOpen = false;
      const side = active ? active.side : 'attacker';
      if (sp.target === 'allAllies' || sp.target === 'allEnemies' || sp.target === 'all') {
        castCombatSpell(ac.combat, side, sp.id, null);
        drainEventsToFx(ac);
        ac.callbacks.onSpell?.();
        renderCombatDom();
        maybeScheduleAiStep();
      } else {
        ac.aimingSpell = sp;
        ac.callbacks.onClick?.();
        renderCombatDom();
      }
    });
  });

  ac.overlay.querySelector('#cmbWaitBtn')?.addEventListener('click', () => {
    if (!active) return;
    performWait(ac.combat, active);
    ac.callbacks.onClick?.();
    renderCombatDom();
    maybeScheduleAiStep();
  });
  ac.overlay.querySelector('#cmbDefendBtn')?.addEventListener('click', () => {
    if (!active) return;
    performDefend(ac.combat, active);
    drainEventsToFx(ac);
    ac.callbacks.onClick?.();
    renderCombatDom();
    maybeScheduleAiStep();
  });
  ac.overlay.querySelector('#cmbAutoBtn')?.addEventListener('click', () => {
    ac.combat.autoBattle = !ac.combat.autoBattle;
    ac.callbacks.onClick?.();
    renderCombatDom();
    maybeScheduleAiStep();
  });
  ac.overlay.querySelector('#cmbFleeBtn')?.addEventListener('click', () => {
    const res = performFlee(ac.combat, humanSide);
    if (!res.ok) ac.callbacks.onError?.(res.reason);
    renderCombatDom();
  });
  ac.overlay.querySelector('#cmbSurrenderBtn')?.addEventListener('click', () => {
    const res = performSurrender(ac.combat, ac.gameState, humanSide);
    if (!res.ok) ac.callbacks.onError?.(res.reason);
    renderCombatDom();
  });
  ac.overlay.querySelector('#cmbContinueBtn')?.addEventListener('click', () => {
    const doneCb = ac.callbacks.onComplete;
    const combatRef = ac.combat;
    const ctxRef = ac.context;
    applyCombatOutcomeToGame(ac.gameState, combatRef, ctxRef);
    closeCombatScreen();
    doneCb?.(combatRef);
  });

  renderActiveCombatFrame(performance.now());
}

function handleHexClick(ac, hex) {
  const c = ac.combat;
  const active = getActiveStack(c);
  if (!active) return;

  // Spell aiming mode
  if (ac.aimingSpell) {
    const sp = ac.aimingSpell;
    const tgtStack = getStackAtHex(c, hex.col, hex.row);
    let targetPayload = null;
    if (sp.target === 'hexRing') targetPayload = hex;
    else if (tgtStack) {
      const isEnemy = tgtStack.side !== active.side;
      if ((sp.target === 'enemy' && isEnemy) || (sp.target === 'ally' && !isEnemy) || sp.target === 'any') {
        targetPayload = tgtStack;
      }
    } else if (sp.effect === 'resurrect') {
      const dead = getDeadStackAtHex(c, active.side, hex.col, hex.row);
      if (dead) targetPayload = dead;
    }
    if (!targetPayload) { ac.callbacks.onError?.('invalidTarget'); return; }
    const res = castCombatSpell(c, active.side, sp.id, targetPayload);
    if (res.ok) {
      ac.aimingSpell = null;
      drainEventsToFx(ac);
      ac.callbacks.onSpell?.(sp.id);
      renderCombatDom();
      maybeScheduleAiStep();
    } else {
      ac.callbacks.onError?.(res.reason);
    }
    return;
  }

  const clickedStack = getStackAtHex(c, hex.col, hex.row);
  if (clickedStack && clickedStack.side !== active.side) {
    if (canStackShoot(c, active)) {
      performRangedAttack(c, active, clickedStack.id);
      drainEventsToFx(ac);
      (ac.callbacks.onShoot || ac.callbacks.onHit)?.();
      renderCombatDom();
      maybeScheduleAiStep();
      return;
    }
    // Melee attack (if adjacent or reachable)
    const moveHex = hexDistance(active, clickedStack) <= 1 ? { col: active.col, row: active.row } : null;
    const res = performMeleeAttack(c, active, clickedStack.id, moveHex);
    if (res.ok) {
      drainEventsToFx(ac);
      ac.callbacks.onHit?.();
      renderCombatDom();
      maybeScheduleAiStep();
    } else {
      ac.callbacks.onError?.('unreachable');
    }
    return;
  }

  // Move to empty reachable hex
  const reach = getStackReachable(c, active);
  if (reach.has(hexKey(hex.col, hex.row))) {
    performMove(c, active, hex.col, hex.row);
    drainEventsToFx(ac);
    ac.callbacks.onStep?.();
    renderCombatDom();
    maybeScheduleAiStep();
  }
}
