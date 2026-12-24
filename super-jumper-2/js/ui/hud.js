// Game HUD: Hearts (with shield ring), active Friend buffs, Pistol / Spacecraft fuel,
// Coins, Score, World label & Boss HP bar.

import { tr } from '../i18n.js';
import { FRIEND_BY_ID } from '../data/characters.js';

export function renderHud(container, bossBar, world) {
  if (!world) {
    container.classList.add('hidden');
    bossBar.classList.add('hidden');
    return;
  }
  const p1 = world.players[0];
  container.classList.remove('hidden');

  const heartsHtml = Array.from({ length: p1.maxHearts }, (_, i) =>
    `<span class="heart ${i < p1.hearts ? 'full' : 'empty'}">${i < p1.hearts ? '❤️' : '🤍'}</span>`
  ).join('');

  const buffsHtml = p1.friends.map(fid => {
    const fr = FRIEND_BY_ID[fid];
    return fr ? `<span class="buff-chip" style="border-color:${fr.color}">${fr.icon}</span>` : '';
  }).join('');

  container.innerHTML = `
    <div class="hud-left">
      <div class="hud-pill">${heartsHtml}${p1.shield ? ' <span class="shield-ico">🛡️</span>' : ''}</div>
      ${buffsHtml ? `<div class="buff-row">${buffsHtml}</div>` : ''}
      ${p1.pistolAmmo > 0 ? `<div class="ammo-pill">✦ ${p1.pistolAmmo}</div>` : ''}
      ${p1.shipT > 0 ? `<div class="ship-pill">🛸 ${Math.ceil(p1.shipT)}s</div>` : ''}
    </div>
    <div class="hud-center">
      <span class="world-pill">${tr('worldLabel', { n: world.worldIdx + 1 })} · ${tr(`world_${world.worldIdx}`)}</span>
    </div>
    <div class="hud-right">
      <div class="hud-pill">🪙 <strong>${world.coins}</strong></div>
      <div class="hud-pill">⭐ <strong>${world.score}</strong></div>
    </div>
  `;

  if (world.boss && world.boss.alive) {
    bossBar.classList.remove('hidden');
    const pct = Math.max(0, Math.round((world.boss.hp / world.boss.maxHp) * 100));
    bossBar.innerHTML = `
      <div class="boss-name">${tr(`boss_${world.boss.kind}`)}</div>
      <div class="boss-track"><div class="boss-fill" style="width:${pct}%"></div></div>
    `;
  } else {
    bossBar.classList.add('hidden');
  }
}
