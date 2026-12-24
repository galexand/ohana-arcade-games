// Full interactive Town Screen (5 tabs + live Canvas panorama) and Hero-to-Hero Trade modal.

import { t } from '../i18n.js';
import { RESOURCES, RESOURCE_KEYS } from '../data/resources.js';
import { getFaction, getHeroDef, getCreatureDef } from '../data/factions.js';
import { BUILDINGS } from '../data/buildings.js';
import { getSpellDef } from '../data/spells.js';
import { getArtifactDef } from '../data/artifacts.js';
import {
  getCastleById,
  getVisitingHero,
  getPlayerHeroes,
  getPlayerCastles,
  getCastleWeeklyGrowth,
  MAX_ARMY_SLOTS,
} from '../engine/state.js';
import {
  HERO_HIRE_COST,
  MAX_HEROES_PER_PLAYER,
  MAX_GARRISON_SLOTS,
  getCastleDailyGold,
  getCastleMageLevel,
  canBuildBuilding,
  buildBuilding,
  getRecruitableUnit,
  getMaxRecruitable,
  recruitUnits,
  swapOrMergeStacks,
  splitStack,
  getUpgradeQuote,
  upgradeStackInCastle,
  disbandStack,
  transferArtifact,
  hireTavernHero,
  getPlayerMarketCount,
  getMarketRate,
  executeMarketTrade,
  canAfford,
} from '../engine/castle.js';
import { renderMiniCrestCanvas, renderMiniPortraitCanvas } from '../render/portraits.js';
import { renderTownPanorama, getTownHotspotAt } from '../render/townRenderer.js';
import { closeModal } from './modals.js';

function costBadgesHtml(cost = {}) {
  return Object.entries(cost)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `<span class="cost-chip">${RESOURCES[k]?.icon || ''} ${v}</span>`)
    .join('');
}

let activeTown = null; // { overlay, state, castleId, tab, hoveredId, selectedSlot, disbandConfirm, recruitTarget, recruitQtyByTier, marketSell, marketBuy, callbacks }

export function isTownOpen() {
  return activeTown !== null;
}

export function getActiveTownCastleId() {
  return activeTown ? activeTown.castleId : null;
}

export function switchActiveTown(nextCastleId) {
  if (!activeTown) return false;
  const currentCastle = getCastleById(activeTown.state, activeTown.castleId);
  const nextCastle = getCastleById(activeTown.state, nextCastleId);
  if (!currentCastle || !nextCastle || nextCastle.owner !== currentCastle.owner) return false;
  if (nextCastle.id === activeTown.castleId) return false;

  activeTown.castleId = nextCastle.id;
  activeTown.state.selectedCastleId = nextCastle.id;
  activeTown.hoveredId = null;
  activeTown.selectedSlot = null;
  activeTown.disbandConfirm = false;
  activeTown.recruitQtyByTier = {};
  activeTown.recruitTarget = getVisitingHero(activeTown.state, nextCastle) ? 'hero' : 'garrison';

  activeTown.callbacks.onClick?.();
  activeTown.callbacks.onSelectCastle?.(nextCastle.id);
  renderTownDom();
  return true;
}

export function cycleActiveTown(delta = 1) {
  if (!activeTown) return false;
  const currentCastle = getCastleById(activeTown.state, activeTown.castleId);
  if (!currentCastle) return false;
  const owned = getPlayerCastles(activeTown.state, currentCastle.owner);
  if (owned.length <= 1) return false;
  const curIdx = Math.max(0, owned.findIndex(c => c.id === currentCastle.id));
  const nextIdx = (curIdx + delta + owned.length) % owned.length;
  return switchActiveTown(owned[nextIdx].id);
}

export function renderActiveTownFrame(timeMs) {
  if (!activeTown) return;
  const canvas = activeTown.overlay.querySelector('#townPanoramaCanvas');
  const castle = getCastleById(activeTown.state, activeTown.castleId);
  if (!canvas || !castle) return;
  const ctx = canvas.getContext('2d');
  renderTownPanorama(ctx, castle, activeTown.state, timeMs, activeTown.hoveredId);
}

export function closeTownScreen() {
  if (!activeTown) return;
  const ov = activeTown.overlay;
  activeTown = null;
  closeModal(ov);
}

export function openTownScreen(overlay, state, castleId, callbacks = {}, initialTab = 'build') {
  const castle = getCastleById(state, castleId);
  if (!castle) return;
  state.selectedCastleId = castleId;
  activeTown = {
    overlay,
    state,
    castleId,
    tab: initialTab,
    hoveredId: null,
    selectedSlot: null, // { zone: 'garrison' | 'hero', idx }
    disbandConfirm: false,
    recruitTarget: getVisitingHero(state, castle) ? 'hero' : 'garrison',
    recruitQtyByTier: {},
    marketSell: 'wood',
    marketBuy: 'gold',
    callbacks,
  };
  renderTownDom();
}

function getBuildingLabel(castle, def) {
  if (def.tier) {
    const fac = getFaction(castle.factionId);
    const c = fac.creatures[def.tier - 1];
    if (c) {
      const unitName = def.isUpgrade && c.upgrade ? t(`unit_${c.upgrade.id}`) : t(`unit_${c.id}`);
      return def.isUpgrade ? `${t('upgradeTag')}: ${unitName}` : unitName;
    }
  }
  return t(`bld_${def.id}`);
}

function getBuildingDesc(castle, def) {
  if (def.income) return t('bldDescIncome', { n: def.income });
  if (def.id === 'fort') return t('bldDescFort');
  if (def.id === 'citadel') return t('bldDescCitadel');
  if (def.id === 'castle') return t('bldDescCastle');
  if (def.id === 'tavern') return t('bldDescTavern');
  if (def.id === 'marketplace') return t('bldDescMarketplace');
  if (def.id === 'well') return t('bldDescWell');
  if (def.mageLevel) return t('bldDescMageGuild', { n: def.mageLevel });
  if (def.tier && !def.isUpgrade) {
    const fac = getFaction(castle.factionId);
    const c = fac.creatures[def.tier - 1];
    return t('bldDescDwelling', { tier: def.tier, growth: c ? c.growth : 4 });
  }
  if (def.tier && def.isUpgrade) {
    return t('bldDescDwellingUp', { tier: def.tier });
  }
  return '';
}

function renderBuildTab(state, castle) {
  return `
    <div class="building-grid">
      ${BUILDINGS.map(def => {
        const built = castle.buildings.includes(def.id);
        const check = canBuildBuilding(state, castle, def.id);
        let statusHtml = '';
        if (built) {
          statusHtml = `<span class="bld-status built">✓ ${t('builtLabel')}</span>`;
        } else if (check.ok) {
          statusHtml = `<button type="button" class="panel-btn btn-green bld-btn" data-build-id="${def.id}">${t('buildAction')}</button>`;
        } else {
          let reasonText = t(`bldReason_${check.reason}`);
          if (check.reason === 'prereq' && check.missingPrereq) {
            const reqDef = BUILDINGS.find(x => x.id === check.missingPrereq);
            reasonText = t('bldNeeds', { name: reqDef ? getBuildingLabel(castle, reqDef) : check.missingPrereq });
          }
          statusHtml = `<span class="bld-status locked">${reasonText}</span>`;
        }
        return `
          <div class="bld-card ${built ? 'is-built' : check.ok ? 'is-ready' : 'is-locked'}">
            <div class="bld-card-top">
              <span class="bld-icon">${def.icon}</span>
              <div class="bld-info">
                <strong>${getBuildingLabel(castle, def)}</strong>
                <small>${getBuildingDesc(castle, def)}</small>
              </div>
            </div>
            ${!built ? `<div class="cost-row">${costBadgesHtml(def.cost)}</div>` : ''}
            <div class="bld-card-foot">${statusHtml}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderRecruitTab(state, castle, ts) {
  const visitor = getVisitingHero(state, castle);
  if (!visitor && ts.recruitTarget === 'hero') ts.recruitTarget = 'garrison';

  const rows = [];
  for (let tier = 1; tier <= 6; tier++) {
    if (!castle.buildings.includes(`dwelling${tier}`)) continue;
    const unit = getRecruitableUnit(castle, tier);
    const avail = castle.pools[tier] || 0;
    const growth = getCastleWeeklyGrowth(castle, tier);
    const maxRec = getMaxRecruitable(state, castle, tier, ts.recruitTarget);
    const curQty = Math.max(0, Math.min(maxRec, ts.recruitQtyByTier[tier] ?? maxRec));
    ts.recruitQtyByTier[tier] = curQty;

    rows.push(`
      <div class="recruit-row">
        <div class="recruit-main">
          <div>
            <strong>T${tier} ${t(`unit_${unit.id}`)}${unit.upgraded ? ' ★' : ''}</strong>
            <div class="recruit-stats">
              ${t('statAtk')} ${unit.atk} · ${t('statDef')} ${unit.def} · ${t('dmgShort')} ${unit.minDmg}-${unit.maxDmg} · HP ${unit.hp} · ${t('spdShort')} ${unit.speed}
            </div>
            <div class="cost-row">${costBadgesHtml(unit.cost)}</div>
          </div>
          <div class="recruit-pool">
            <span class="pool-num">${avail}</span>
            <small>+${growth}/${t('weekShort')}</small>
          </div>
        </div>
        <div class="recruit-controls">
          <input type="range" min="0" max="${Math.max(1, maxRec)}" value="${curQty}" data-rec-range="${tier}" ${maxRec === 0 ? 'disabled' : ''}>
          <span class="rec-qty-badge" id="recQty_${tier}">${curQty}</span>
          <button type="button" class="mini-pill" data-rec-preset="${tier}" data-val="1" ${maxRec < 1 ? 'disabled' : ''}>1</button>
          <button type="button" class="mini-pill" data-rec-preset="${tier}" data-val="${Math.max(1, Math.floor(maxRec / 2))}" ${maxRec < 2 ? 'disabled' : ''}>½</button>
          <button type="button" class="mini-pill" data-rec-preset="${tier}" data-val="${maxRec}" ${maxRec < 1 ? 'disabled' : ''}>Max</button>
          <button type="button" class="panel-btn btn-green rec-buy-btn" data-rec-buy="${tier}" ${curQty <= 0 ? 'disabled' : ''}>${t('recruitBtn')}</button>
        </div>
      </div>
    `);
  }

  return `
    <div class="target-toggle">
      <span class="section-label">${t('recruitTargetLabel')}:</span>
      <button type="button" class="pill-btn ${ts.recruitTarget === 'hero' ? 'selected' : ''}" data-rec-target="hero" ${!visitor ? 'disabled' : ''}>
        ${visitor ? `🛡️ ${t(`hero_${visitor.defId}`)}` : `🛡️ ${t('noVisitingHero')}`}
      </button>
      <button type="button" class="pill-btn ${ts.recruitTarget === 'garrison' ? 'selected' : ''}" data-rec-target="garrison">
        🏰 ${t('tabGarrison')}
      </button>
    </div>
    <div class="recruit-list">${rows.length ? rows.join('') : `<div class="callout-banner">${t('noDwellingsBuilt')}</div>`}</div>
  `;
}

function renderSlotStrip(list, zone, selectedSlot, maxSlots = MAX_GARRISON_SLOTS) {
  const html = [];
  for (let i = 0; i < maxSlots; i++) {
    const s = list[i] || null;
    const isSel = selectedSlot && selectedSlot.zone === zone && selectedSlot.idx === i;
    if (!s) {
      html.push(`<button type="button" class="slot-card empty ${isSel ? 'selected' : ''}" data-zone="${zone}" data-idx="${i}">+</button>`);
    } else {
      const def = getCreatureDef(s.unitId, s.upgraded);
      html.push(`
        <button type="button" class="slot-card ${isSel ? 'selected' : ''}" data-zone="${zone}" data-idx="${i}">
          <span class="slot-qty">${s.qty}×</span>
          <span class="slot-name">${def ? t(`unit_${def.id}`) : s.unitId}${s.upgraded ? ' ★' : ''}</span>
        </button>
      `);
    }
  }
  return `<div class="garrison-strip">${html.join('')}</div>`;
}

function renderGarrisonTab(state, castle, ts) {
  const visitor = getVisitingHero(state, castle);
  let actionHtml = `<div class="callout-banner">${t('garrisonHint')}</div>`;

  if (ts.selectedSlot) {
    const list = ts.selectedSlot.zone === 'hero' ? (visitor ? visitor.army : null) : castle.garrison;
    const stack = list ? list[ts.selectedSlot.idx] : null;
    if (stack && list) {
      const def = getCreatureDef(stack.unitId, stack.upgraded);
      const isHero = ts.selectedSlot.zone === 'hero';
      const canSplit = stack.qty >= 2 && list.length < MAX_ARMY_SLOTS;
      const canDisband = !isHero || list.length > 1;
      const quote = getUpgradeQuote(castle, stack);
      const canAffordUp = quote.ok && canAfford(state.players[castle.owner], quote.totalCost);

      actionHtml = `
        <div class="slot-action-bar">
          <div class="slot-action-title">
            <strong>${stack.qty}× ${def ? t(`unit_${def.id}`) : stack.unitId}</strong>
          </div>
          <div class="slot-action-btns">
            <button type="button" class="hud-btn" id="garSplitBtn" ${!canSplit ? 'disabled' : ''}>✂️ ${t('splitBtn')}</button>
            <button type="button" class="hud-btn btn-accent" id="garUpgradeBtn" ${!canAffordUp ? 'disabled' : ''} title="${quote.ok ? '' : t('upgradeNotAvail')}">
              ⬆️ ${t('upgradeBtn')}${quote.ok ? ` (${quote.totalCost.gold || 0}🪙)` : ''}
            </button>
            ${ts.disbandConfirm
              ? `<button type="button" class="hud-btn btn-red" id="garDisbandConfirmBtn">✓ ${t('confirmDisband')}</button>
                 <button type="button" class="hud-btn" id="garDisbandCancelBtn">${t('cancel')}</button>`
              : `<button type="button" class="hud-btn btn-red" id="garDisbandBtn" ${!canDisband ? 'disabled' : ''}>🗑️ ${t('disbandBtn')}</button>`}
          </div>
        </div>
      `;
    } else {
      ts.selectedSlot = null;
    }
  }

  return `
    <div class="garrison-section">
      <div class="section-label">🏰 ${t('castleGarrison')}</div>
      ${renderSlotStrip(castle.garrison, 'garrison', ts.selectedSlot)}
    </div>
    <div class="garrison-section">
      <div class="section-label">
        ${visitor ? `🛡️ ${t(`hero_${visitor.defId}`)} (${t('levelLabel', { n: visitor.level })})` : `🛡️ ${t('noVisitingHero')}`}
      </div>
      ${visitor ? renderSlotStrip(visitor.army, 'hero', ts.selectedSlot) : `<div class="callout-banner">${t('moveHeroToGate')}</div>`}
    </div>
    ${actionHtml}
  `;
}

function renderTavernTab(state, castle) {
  const hasTavern = castle.buildings.includes('tavern');
  if (!hasTavern) {
    return `<div class="callout-banner">${t('needTavernMsg')}</div>`;
  }
  const pHeroes = getPlayerHeroes(state, castle.owner);
  const visitor = getVisitingHero(state, castle);
  const canHireBase = pHeroes.length < MAX_HEROES_PER_PLAYER && !visitor && canAfford(state.players[castle.owner], HERO_HIRE_COST);
  const list = castle.tavernHeroes || [];

  return `
    <div class="callout-banner">
      🍹 ${t('tavernMoraleNote')} · ${t('heroesCount', { cur: pHeroes.length, max: MAX_HEROES_PER_PLAYER })}
      ${visitor ? ` · <strong>${t('entranceOccupiedWarn')}</strong>` : ''}
    </div>
    <div class="tavern-grid">
      ${list.length ? list.map(defId => {
        const def = getHeroDef(defId);
        if (!def) return '';
        return `
          <div class="tavern-card">
            <canvas width="64" height="64" data-tav-portrait="${def.portrait}"></canvas>
            <div class="tavern-info">
              <strong>${t(`hero_${def.id}`)}</strong>
              <small>${t(`fac_${def.factionId}`)} · ${t(`heroClass_${def.heroClass}`)}</small>
              <small>${t('statAtk')} ${def.attack} / ${t('statDef')} ${def.defense} / ${t('statPwr')} ${def.spellPower} / ${t('statKnw')} ${def.knowledge}</small>
            </div>
            <button type="button" class="panel-btn btn-gold" data-hire-id="${def.id}" ${!canHireBase ? 'disabled' : ''}>
              ${t('hireBtn')} (${HERO_HIRE_COST.gold}🪙)
            </button>
          </div>
        `;
      }).join('') : `<div class="callout-banner">${t('tavernEmpty')}</div>`}
    </div>
  `;
}

function renderMarketGuildTab(state, castle, ts) {
  const markets = getPlayerMarketCount(state, castle.owner);
  const player = state.players[castle.owner];
  const rate = markets > 0 ? getMarketRate(markets, ts.marketSell, ts.marketBuy) : null;
  const maxBatches = rate ? Math.floor((player.resources[ts.marketSell] || 0) / rate.sellAmount) : 0;

  const mageLvl = getCastleMageLevel(castle);
  const spellsHtml = (castle.spells || []).map(spId => {
    const sp = getSpellDef(spId);
    return `<span class="info-tag">${sp ? sp.icon : '✨'} L${sp ? sp.level : 1} ${t(`spell_${spId}`)} (${sp ? sp.mana : 0})</span>`;
  }).join('');

  return `
    <div class="mg-grid">
      <div class="mg-card">
        <div class="section-label">⚖️ ${t('bld_marketplace')} (${markets})</div>
        ${markets <= 0
          ? `<div class="callout-banner">${t('needMarketMsg')}</div>`
          : `
            <div class="market-label">${t('marketSell')}:</div>
            <div class="market-res-row">
              ${RESOURCE_KEYS.map(k => `
                <button type="button" class="res-pick ${ts.marketSell === k ? 'selected' : ''}" data-mk-sell="${k}">
                  ${RESOURCES[k].icon} ${player.resources[k] || 0}
                </button>
              `).join('')}
            </div>
            <div class="market-label">${t('marketBuy')}:</div>
            <div class="market-res-row">
              ${RESOURCE_KEYS.map(k => `
                <button type="button" class="res-pick ${ts.marketBuy === k ? 'selected' : ''}" data-mk-buy="${k}" ${ts.marketSell === k ? 'disabled' : ''}>
                  ${RESOURCES[k].icon} ${t(`res_${k}`)}
                </button>
              `).join('')}
            </div>
            ${rate ? `
              <div class="market-rate-box">
                ${t('marketRate', { sell: `${rate.sellAmount} ${RESOURCES[ts.marketSell].icon}`, buy: `${rate.buyAmount} ${RESOURCES[ts.marketBuy].icon}` })}
              </div>
              <div class="slot-action-btns">
                <button type="button" class="panel-btn btn-green" data-mk-trade="1" ${maxBatches < 1 ? 'disabled' : ''}>${t('tradeBtn')} ×1</button>
                <button type="button" class="panel-btn btn-gold" data-mk-trade="5" ${maxBatches < 5 ? 'disabled' : ''}>${t('tradeBtn')} ×5</button>
              </div>
            ` : ''}
          `}
      </div>

      <div class="mg-card">
        <div class="section-label">🔮 ${t('mageGuildHeader', { level: mageLvl })}</div>
        ${mageLvl <= 0
          ? `<div class="callout-banner">${t('needGuildMsg')}</div>`
          : `<div class="tag-list">${spellsHtml || `<span class="info-tag">${t('noneYet')}</span>`}</div>
             <div class="callout-banner" style="margin-top:8px">${t('guildAutoTeachNote')}</div>`}
      </div>
    </div>
  `;
}

function renderTownDom() {
  if (!activeTown) return;
  const ts = activeTown;
  const castle = getCastleById(ts.state, ts.castleId);
  if (!castle) { closeTownScreen(); return; }

  const dailyGold = getCastleDailyGold(castle);
  const ownedCastles = getPlayerCastles(ts.state, castle.owner);
  const castleIdx = ownedCastles.findIndex(c => c.id === castle.id);
  const multiPrefix = ownedCastles.length > 1 ? `🏰 ${castleIdx + 1}/${ownedCastles.length} · ` : '';
  const switcherHtml = ownedCastles.length > 1 ? `
      <div class="town-switcher" role="navigation" aria-label="${t('castleBtn')}">
        <button type="button" class="town-nav-btn" id="townPrevBtn" title="${t('prevCastle')}">◀</button>
        <div class="town-switch-list">
          ${ownedCastles.map(c => {
            const active = c.id === castle.id;
            const hasVisitor = Boolean(getVisitingHero(ts.state, c));
            return `
              <button type="button" class="town-switch-pill ${active ? 'active' : ''}" data-switch-castle="${c.id}">
                <span class="town-build-dot ${c.builtToday ? 'done' : 'ready'}"></span>
                <span>${t(c.nameKey)}</span>
                ${hasVisitor ? '<span class="town-visitor-tag">🛡️</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
        <button type="button" class="town-nav-btn" id="townNextBtn" title="${t('nextCastle')}">▶</button>
      </div>
  ` : '';
  let bodyHtml = '';
  if (ts.tab === 'build') bodyHtml = renderBuildTab(ts.state, castle);
  else if (ts.tab === 'recruit') bodyHtml = renderRecruitTab(ts.state, castle, ts);
  else if (ts.tab === 'garrison') bodyHtml = renderGarrisonTab(ts.state, castle, ts);
  else if (ts.tab === 'tavern') bodyHtml = renderTavernTab(ts.state, castle);
  else bodyHtml = renderMarketGuildTab(ts.state, castle, ts);

  ts.overlay.classList.remove('hidden');
  ts.overlay.innerHTML = `
    <div class="modal-card town-modal">
      <div class="modal-header town-header">
        <div class="town-title-wrap">
          <canvas width="40" height="40" id="townCrestCanvas"></canvas>
          <div>
            <div class="modal-title">${t(castle.nameKey)}</div>
            <div class="town-sub">${multiPrefix}+${dailyGold}🪙/${t('dayShort')} · ${castle.builtToday ? t('builtTodayBadge') : t('readyToBuildBadge')}</div>
          </div>
        </div>
        <button type="button" class="mini-icon-btn" id="townCloseX">✕</button>
      </div>
      ${switcherHtml}

      <div class="town-canvas-wrap">
        <canvas id="townPanoramaCanvas" width="760" height="240"></canvas>
      </div>

      <div class="town-tabs" role="tablist">
        ${['build', 'recruit', 'garrison', 'tavern', 'market'].map(tab => `
          <button type="button" class="town-tab-btn ${ts.tab === tab ? 'active' : ''}" data-town-tab="${tab}">
            ${t(`tab_${tab}`)}
          </button>
        `).join('')}
      </div>

      <div class="modal-body town-body">${bodyHtml}</div>
    </div>
  `;

  renderMiniCrestCanvas(ts.overlay.querySelector('#townCrestCanvas'), castle.factionId);
  ts.overlay.querySelectorAll('canvas[data-tav-portrait]').forEach(c => {
    renderMiniPortraitCanvas(c, c.dataset.tavPortrait);
  });

  // Draw initial panorama frame right away
  renderActiveTownFrame(performance.now());

  // Wire panorama hover/click
  const pano = ts.overlay.querySelector('#townPanoramaCanvas');
  pano.addEventListener('pointermove', (e) => {
    const rect = pano.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const hs = getTownHotspotAt(nx, ny, castle);
    ts.hoveredId = hs ? hs.id : null;
  });
  pano.addEventListener('pointerleave', () => { ts.hoveredId = null; });
  pano.addEventListener('click', (e) => {
    const rect = pano.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const hs = getTownHotspotAt(nx, ny, castle);
    if (hs) {
      ts.tab = hs.tab;
      ts.callbacks.onClick?.();
      renderTownDom();
    }
  });

  // Close, Switcher & Tabs
  ts.overlay.querySelector('#townCloseX')?.addEventListener('click', () => {
    ts.callbacks.onClick?.();
    closeTownScreen();
    ts.callbacks.onChange?.();
  });
  ts.overlay.querySelector('#townPrevBtn')?.addEventListener('click', () => cycleActiveTown(-1));
  ts.overlay.querySelector('#townNextBtn')?.addEventListener('click', () => cycleActiveTown(1));
  ts.overlay.querySelectorAll('[data-switch-castle]').forEach(btn => {
    btn.addEventListener('click', () => switchActiveTown(btn.dataset.switchCastle));
  });
  ts.overlay.querySelector('.town-switch-pill.active')?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  ts.overlay.querySelectorAll('[data-town-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      ts.tab = btn.dataset.townTab;
      ts.selectedSlot = null;
      ts.disbandConfirm = false;
      ts.callbacks.onClick?.();
      renderTownDom();
    });
  });

  // Build actions
  ts.overlay.querySelectorAll('[data-build-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = buildBuilding(ts.state, castle, btn.dataset.buildId);
      if (res.ok) {
        ts.callbacks.onBuild?.(res);
        ts.callbacks.onChange?.();
        renderTownDom();
      }
    });
  });

  // Recruit actions
  ts.overlay.querySelectorAll('[data-rec-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      ts.recruitTarget = btn.dataset.recTarget;
      ts.recruitQtyByTier = {};
      ts.callbacks.onClick?.();
      renderTownDom();
    });
  });
  ts.overlay.querySelectorAll('[data-rec-range]').forEach(input => {
    input.addEventListener('input', () => {
      const tier = Number(input.dataset.recRange);
      const val = Number(input.value);
      ts.recruitQtyByTier[tier] = val;
      const badge = ts.overlay.querySelector(`#recQty_${tier}`);
      if (badge) badge.textContent = String(val);
      const buyBtn = ts.overlay.querySelector(`[data-rec-buy="${tier}"]`);
      if (buyBtn) buyBtn.disabled = val <= 0;
    });
  });
  ts.overlay.querySelectorAll('[data-rec-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tier = Number(btn.dataset.recPreset);
      ts.recruitQtyByTier[tier] = Number(btn.dataset.val);
      ts.callbacks.onClick?.();
      renderTownDom();
    });
  });
  ts.overlay.querySelectorAll('[data-rec-buy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tier = Number(btn.dataset.recBuy);
      const qty = ts.recruitQtyByTier[tier] || 0;
      const res = recruitUnits(ts.state, castle, tier, qty, ts.recruitTarget);
      if (res.ok) {
        ts.recruitQtyByTier[tier] = 0;
        ts.callbacks.onRecruit?.(res);
        ts.callbacks.onChange?.();
        renderTownDom();
      } else {
        ts.callbacks.onError?.(res.reason);
      }
    });
  });

  // Garrison slot interactions
  ts.overlay.querySelectorAll('.slot-card[data-zone]').forEach(btn => {
    btn.addEventListener('click', () => {
      const zone = btn.dataset.zone;
      const idx = Number(btn.dataset.idx);
      const visitor = getVisitingHero(ts.state, castle);
      const list = zone === 'hero' ? (visitor ? visitor.army : null) : castle.garrison;
      if (!list) return;

      if (!ts.selectedSlot) {
        if (!list[idx]) return;
        ts.selectedSlot = { zone, idx };
        ts.disbandConfirm = false;
        ts.callbacks.onClick?.();
        renderTownDom();
        return;
      }

      if (ts.selectedSlot.zone === zone && ts.selectedSlot.idx === idx) {
        ts.selectedSlot = null;
        ts.disbandConfirm = false;
        renderTownDom();
        return;
      }

      const srcList = ts.selectedSlot.zone === 'hero' ? visitor.army : castle.garrison;
      const res = swapOrMergeStacks(
        srcList, ts.selectedSlot.idx,
        list, idx,
        ts.selectedSlot.zone === 'hero',
        zone === 'hero'
      );
      if (!res.ok) {
        ts.callbacks.onError?.(res.reason);
      } else {
        ts.callbacks.onClick?.();
      }
      ts.selectedSlot = null;
      ts.disbandConfirm = false;
      ts.callbacks.onChange?.();
      renderTownDom();
    });
  });

  // Split / Upgrade / Disband buttons
  ts.overlay.querySelector('#garSplitBtn')?.addEventListener('click', () => {
    if (!ts.selectedSlot) return;
    const visitor = getVisitingHero(ts.state, castle);
    const list = ts.selectedSlot.zone === 'hero' ? visitor.army : castle.garrison;
    const st = list[ts.selectedSlot.idx];
    if (!st || st.qty < 2) return;
    const res = splitStack(list, ts.selectedSlot.idx, Math.floor(st.qty / 2));
    if (res.ok) ts.callbacks.onClick?.();
    else ts.callbacks.onError?.(res.reason);
    ts.selectedSlot = null;
    ts.callbacks.onChange?.();
    renderTownDom();
  });
  ts.overlay.querySelector('#garUpgradeBtn')?.addEventListener('click', () => {
    if (!ts.selectedSlot) return;
    const visitor = getVisitingHero(ts.state, castle);
    const list = ts.selectedSlot.zone === 'hero' ? visitor.army : castle.garrison;
    const res = upgradeStackInCastle(ts.state, castle, list, ts.selectedSlot.idx);
    if (res.ok) ts.callbacks.onUpgrade?.(res);
    else ts.callbacks.onError?.(res.reason);
    ts.selectedSlot = null;
    ts.callbacks.onChange?.();
    renderTownDom();
  });
  ts.overlay.querySelector('#garDisbandBtn')?.addEventListener('click', () => {
    ts.disbandConfirm = true;
    renderTownDom();
  });
  ts.overlay.querySelector('#garDisbandCancelBtn')?.addEventListener('click', () => {
    ts.disbandConfirm = false;
    renderTownDom();
  });
  ts.overlay.querySelector('#garDisbandConfirmBtn')?.addEventListener('click', () => {
    if (!ts.selectedSlot) return;
    const visitor = getVisitingHero(ts.state, castle);
    const list = ts.selectedSlot.zone === 'hero' ? visitor.army : castle.garrison;
    const res = disbandStack(list, ts.selectedSlot.idx, ts.selectedSlot.zone === 'hero');
    if (!res.ok) ts.callbacks.onError?.(res.reason);
    else ts.callbacks.onClick?.();
    ts.selectedSlot = null;
    ts.disbandConfirm = false;
    ts.callbacks.onChange?.();
    renderTownDom();
  });

  // Tavern hiring
  ts.overlay.querySelectorAll('[data-hire-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = hireTavernHero(ts.state, castle, btn.dataset.hireId);
      if (res.ok) {
        ts.callbacks.onHire?.(res);
        ts.callbacks.onChange?.();
        renderTownDom();
      } else {
        ts.callbacks.onError?.(res.reason);
      }
    });
  });

  // Marketplace trading
  ts.overlay.querySelectorAll('[data-mk-sell]').forEach(btn => {
    btn.addEventListener('click', () => {
      ts.marketSell = btn.dataset.mkSell;
      if (ts.marketSell === ts.marketBuy) {
        ts.marketBuy = RESOURCE_KEYS.find(k => k !== ts.marketSell);
      }
      renderTownDom();
    });
  });
  ts.overlay.querySelectorAll('[data-mk-buy]').forEach(btn => {
    btn.addEventListener('click', () => {
      ts.marketBuy = btn.dataset.mkBuy;
      renderTownDom();
    });
  });
  ts.overlay.querySelectorAll('[data-mk-trade]').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = executeMarketTrade(ts.state, castle.owner, ts.marketSell, ts.marketBuy, Number(btn.dataset.mkTrade));
      if (res.ok) {
        ts.callbacks.onTrade?.(res);
        ts.callbacks.onChange?.();
        renderTownDom();
      } else {
        ts.callbacks.onError?.(res.reason);
      }
    });
  });
}

// ============ HERO-TO-HERO TRADE MODAL ============
export function showHeroTradeModal(overlay, state, heroA, heroB, callbacks = {}) {
  let sel = null; // { side: 'A' | 'B', idx }

  function render() {
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="modal-card wide">
        <div class="modal-header">
          <div class="modal-title">🤝 ${t('tradeModalTitle')}</div>
          <button type="button" class="mini-icon-btn" id="tradeCloseX">✕</button>
        </div>
        <div class="modal-body">
          <div class="trade-columns">
            <div class="trade-col">
              <div class="trade-hero-head">
                <canvas width="52" height="52" id="tradePortraitA"></canvas>
                <div><strong>${t(`hero_${heroA.defId}`)}</strong><br><small>${t('levelLabel', { n: heroA.level })}</small></div>
              </div>
              <div class="section-label">${t('armyLabel')}</div>
              ${renderSlotStrip(heroA.army, 'A', sel ? { zone: sel.side, idx: sel.idx } : null)}
              <div class="section-label">${t('artifactsLabel')}</div>
              <div class="tag-list">
                ${heroA.artifacts.length ? heroA.artifacts.map((aId, i) => `
                  <button type="button" class="info-tag trade-art-btn" data-art-from="A" data-art-idx="${i}">
                    ${getArtifactDef(aId)?.icon || '✨'} ${t(`art_${aId}`)} →
                  </button>
                `).join('') : `<span class="info-tag">${t('noneYet')}</span>`}
              </div>
            </div>

            <div class="trade-col">
              <div class="trade-hero-head">
                <canvas width="52" height="52" id="tradePortraitB"></canvas>
                <div><strong>${t(`hero_${heroB.defId}`)}</strong><br><small>${t('levelLabel', { n: heroB.level })}</small></div>
              </div>
              <div class="section-label">${t('armyLabel')}</div>
              ${renderSlotStrip(heroB.army, 'B', sel ? { zone: sel.side, idx: sel.idx } : null)}
              <div class="section-label">${t('artifactsLabel')}</div>
              <div class="tag-list">
                ${heroB.artifacts.length ? heroB.artifacts.map((aId, i) => `
                  <button type="button" class="info-tag trade-art-btn" data-art-from="B" data-art-idx="${i}">
                    ← ${getArtifactDef(aId)?.icon || '✨'} ${t(`art_${aId}`)}
                  </button>
                `).join('') : `<span class="info-tag">${t('noneYet')}</span>`}
              </div>
            </div>
          </div>
          <div class="callout-banner">${t('tradeHint')}</div>
        </div>
        <div class="modal-footer">
          <button type="button" class="panel-btn btn-gold" id="tradeDoneBtn">${t('close')}</button>
        </div>
      </div>
    `;

    renderMiniPortraitCanvas(overlay.querySelector('#tradePortraitA'), heroA.portrait);
    renderMiniPortraitCanvas(overlay.querySelector('#tradePortraitB'), heroB.portrait);

    const close = () => {
      closeModal(overlay);
      callbacks.onChange?.();
    };
    overlay.querySelector('#tradeCloseX')?.addEventListener('click', close);
    overlay.querySelector('#tradeDoneBtn')?.addEventListener('click', close);

    overlay.querySelectorAll('.slot-card[data-zone]').forEach(btn => {
      btn.addEventListener('click', () => {
        const side = btn.dataset.zone;
        const idx = Number(btn.dataset.idx);
        const list = side === 'A' ? heroA.army : heroB.army;
        if (!sel) {
          if (!list[idx]) return;
          sel = { side, idx };
          render();
          return;
        }
        const srcList = sel.side === 'A' ? heroA.army : heroB.army;
        const res = swapOrMergeStacks(srcList, sel.idx, list, idx, true, true);
        if (!res.ok) callbacks.onError?.(res.reason);
        sel = null;
        render();
      });
    });

    overlay.querySelectorAll('[data-art-from]').forEach(btn => {
      btn.addEventListener('click', () => {
        const from = btn.dataset.artFrom === 'A' ? heroA : heroB;
        const to = btn.dataset.artFrom === 'A' ? heroB : heroA;
        transferArtifact(from, to, Number(btn.dataset.artIdx));
        callbacks.onClick?.();
        render();
      });
    });
  }

  void state;
  render();
}
