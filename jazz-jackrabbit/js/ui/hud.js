// Dirty-checked arcade HUD bar & animated Boss HP bar (zero 60Hz DOM thrash!).

import { t } from '../i18n.js';
import { WEAPONS } from '../data/weapons.js';

let lastHudSig = '';
let lastBossSig = '';

function playerCardHtml(p, isP2 = false) {
  const hearts = '❤️'.repeat(Math.max(0, p.hp)) + '🖤'.repeat(Math.max(0, p.maxHp - p.hp));
  const sugarPct = p.sugarTimer > 0 ? Math.round((p.sugarTimer / 8) * 100) : Math.round(p.sugarMeter);
  const wStrip = WEAPONS.map(w => {
    const unlocked = p.unlocked.has(w.id);
    const active = p.weaponId === w.id;
    const ammo = w.infinite ? t('infinite') : (p.ammo[w.id] || 0);
    return `<span class="w-chip ${active ? 'active' : ''} ${!unlocked ? 'locked' : ''}">${w.icon}${unlocked ? ammo : ''}</span>`;
  }).join('');
  const shieldPips = p.shield ? `<span>🛡️${'•'.repeat(Math.max(1, p.shieldHp || 1))}</span>` : '';

  return `
    <div class="hud-card ${isP2 ? 'p2' : ''}">
      <div class="hud-row">
        <strong>${t(`char_${p.charId}`)}</strong>
        <span class="hud-hearts">${hearts}</span>
      </div>
      <div class="hud-row">
        <span class="hud-score">★ ${p.score}</span>
        <span class="hud-gems">💎 ${p.gems}</span>
        ${shieldPips}
      </div>
      <div class="sugar-track"><div class="sugar-fill" style="width:${sugarPct}%"></div></div>
      <div class="weapon-strip">${wStrip}</div>
    </div>
  `;
}

function getPlayerSig(p) {
  const sugarPct = p.sugarTimer > 0 ? Math.round((p.sugarTimer / 8) * 100) : Math.round(p.sugarMeter);
  const ammoSig = WEAPONS.map(w => (p.unlocked.has(w.id) ? `${w.id}:${w.infinite ? 'I' : (p.ammo[w.id] || 0)}` : '')).join(',');
  return `${p.charId}|${p.hp}|${p.score}|${p.gems}|${p.shield || ''}:${p.shieldHp || 0}|${sugarPct}|${p.weaponId}|${ammoSig}`;
}

export function renderHud(hudEl, bossEl, world) {
  if (!world) {
    hudEl.classList.add('hidden');
    bossEl.classList.add('hidden');
    lastHudSig = '';
    lastBossSig = '';
    return;
  }
  hudEl.classList.remove('hidden');
  const p1 = world.players[0];
  const p2 = world.players[1] || null;
  const centerText = world.level.isRushArena
    ? `⏱ ${Math.ceil(world.rushTimer)}s`
    : t(`world_${world.level.meta.id}`);

  const sig = `${centerText}|${getPlayerSig(p1)}|${p2 ? getPlayerSig(p2) : ''}`;
  if (sig !== lastHudSig) {
    lastHudSig = sig;
    hudEl.innerHTML = `
      ${playerCardHtml(p1, false)}
      <div class="hud-center">${centerText}</div>
      ${p2 ? playerCardHtml(p2, true) : ''}
    `;
  }

  if (world.boss && world.boss.alive && world.boss.activated) {
    bossEl.classList.remove('hidden');
    const bSig = `${world.boss.type}|${world.boss.phase}|${Math.ceil(world.boss.hp)}`;
    if (bSig !== lastBossSig) {
      lastBossSig = bSig;
      const pct = Math.max(0, Math.min(100, (world.boss.hp / world.boss.maxHp) * 100));
      bossEl.innerHTML = `
        <div class="boss-label">
          <span>${t(`boss_${world.boss.type}`)}${world.boss.type === 'devanMecha' ? ` · ${t('phaseLabel', { n: world.boss.phase })}` : ''}</span>
          <span>${Math.ceil(world.boss.hp)} / ${world.boss.maxHp}</span>
        </div>
        <div class="boss-track"><div class="boss-fill" style="width:${pct}%"></div></div>
      `;
    }
  } else {
    bossEl.classList.add('hidden');
    lastBossSig = '';
  }
}

export function showBanner(bannerEl, text) {
  bannerEl.innerHTML = `<div class="world-banner">${text}</div>`;
  setTimeout(() => {
    if (bannerEl.textContent === text) bannerEl.innerHTML = '';
  }, 2300);
}
