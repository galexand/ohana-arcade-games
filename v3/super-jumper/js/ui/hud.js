// Zero-thrash memoized Game HUD for 1P & 2P Co-Op:
// hearts (with shield ring), active Friend buffs, debuff countdown chips,
// Pistol / Spacecraft fuel, Coins, Score, World label & arena-gated Boss HP bar.

import { tr } from '../i18n.js';
import { FRIEND_BY_ID } from '../data/characters.js';

let lastHudSig = '';
let lastBossSig = '';
let bossFillNode = null;
let bossNameNode = null;

function buildPlayerStrip(p, showTag) {
  const heartsHtml = Array.from({ length: p.maxHearts }, (_, i) =>
    `<span class="heart ${i < p.hearts ? 'full' : 'empty'}">${i < p.hearts ? '❤️' : '🤍'}</span>`
  ).join('');

  const tag = showTag ? `<span class="p-tag p-tag-${p.index}">${p.index === 0 ? tr('p1Tag') : tr('p2Tag')}</span>` : '';

  const buffsHtml = p.friends.map(fid => {
    const fr = FRIEND_BY_ID[fid];
    return fr ? `<span class="buff-chip" style="border-color:${fr.color}">${fr.icon}</span>` : '';
  }).join('');

  const debuffs = [];
  if (p.confusedT > 0) debuffs.push(`<span class="debuff-chip">🌀${Math.ceil(p.confusedT)}</span>`);
  if (p.hyperT > 0) debuffs.push(`<span class="debuff-chip">⚡${Math.ceil(p.hyperT)}</span>`);
  if (p.halfPowerT > 0) debuffs.push(`<span class="debuff-chip">½${Math.ceil(p.halfPowerT)}</span>`);
  if (p.napT > 0) debuffs.push(`<span class="debuff-chip">💤${Math.ceil(p.napT)}</span>`);
  if (p.miniT > 0) debuffs.push(`<span class="debuff-chip">👶${Math.ceil(p.miniT)}</span>`);

  return `
    <div class="hud-player ${p.alive ? '' : 'dead'}">
      <div class="hud-pill">${tag}${heartsHtml}${p.shield ? ' <span class="shield-ico">🛡️</span>' : ''}</div>
      ${buffsHtml ? `<div class="buff-row">${buffsHtml}</div>` : ''}
      ${debuffs.length ? `<div class="buff-row">${debuffs.join('')}</div>` : ''}
      ${p.pistolAmmo > 0 ? `<div class="ammo-pill">✦ ${p.pistolAmmo}</div>` : ''}
      ${p.shipT > 0 ? `<div class="ship-pill ${p.shipT < 2.5 ? 'low-fuel' : ''}">🛸 ${Math.ceil(p.shipT)}s</div>` : ''}
    </div>
  `;
}

export function renderHud(container, bossBar, world) {
  if (!world) {
    container.classList.add('hidden');
    bossBar.classList.add('hidden');
    lastHudSig = '';
    lastBossSig = '';
    return;
  }
  container.classList.remove('hidden');

  const is2p = world.players.length === 2;
  const hudSig = [
    world.worldIdx,
    world.coins,
    world.score,
    tr('worldLabel', { n: world.worldIdx + 1 }),
    world.players.map(p => [
      p.alive ? 1 : 0, p.hearts, p.maxHearts, p.shield ? 1 : 0,
      p.pistolAmmo, Math.ceil(p.shipT), p.friends.join(','),
      Math.ceil(p.confusedT), Math.ceil(p.hyperT), Math.ceil(p.halfPowerT),
      Math.ceil(p.napT), Math.ceil(p.miniT),
    ].join(':')).join('|'),
  ].join('#');

  if (hudSig !== lastHudSig) {
    lastHudSig = hudSig;
    container.innerHTML = `
      <div class="hud-left ${is2p ? 'coop' : ''}">
        ${world.players.map(p => buildPlayerStrip(p, is2p)).join('')}
      </div>
      <div class="hud-center">
        <span class="world-pill">${tr('worldLabel', { n: world.worldIdx + 1 })} · ${tr(`world_${world.worldIdx}`)}</span>
      </div>
      <div class="hud-right">
        <div class="hud-pill">🪙 <strong>${world.coins}</strong></div>
        <div class="hud-pill">⭐ <strong>${world.score}</strong></div>
      </div>
    `;
  }

  const showBoss = Boolean(world.boss && world.boss.alive && world.bossTriggered);
  if (showBoss) {
    bossBar.classList.remove('hidden');
    const pct = Math.max(0, Math.round((world.boss.hp / world.boss.maxHp) * 100));
    const nameTxt = tr(`boss_${world.boss.kind}`);
    const bKey = `${world.boss.kind}|${nameTxt}`;
    if (lastBossSig !== bKey || !bossFillNode || !bossBar.contains(bossFillNode)) {
      lastBossSig = bKey;
      bossBar.innerHTML = `
        <div class="boss-name" data-role="bname">${nameTxt}</div>
        <div class="boss-track"><div class="boss-fill" data-role="bfill" style="width:${pct}%"></div></div>
      `;
      bossNameNode = bossBar.querySelector('[data-role="bname"]');
      bossFillNode = bossBar.querySelector('[data-role="bfill"]');
    } else {
      if (bossNameNode && bossNameNode.textContent !== nameTxt) bossNameNode.textContent = nameTxt;
      if (bossFillNode) bossFillNode.style.width = `${pct}%`;
    }
  } else {
    bossBar.classList.add('hidden');
  }
}
