// Modals: Treasure Chest, Level-Up, Hero Sheet, Castle Overview (Stage 1),
// Encounter Preview (Stage 1), and Hot-Seat Pass-the-Device screen.

import { t } from '../i18n.js';
import { getCreatureDef, getFaction, getHeroSpecialty } from '../data/factions.js';
import { getArtifactDef } from '../data/artifacts.js';
import { SKILLS } from '../data/skills.js';
import { getSpellDef } from '../data/spells.js';
import { getHeroEffectiveStats, getHeroMaxMana, getHeroMaxMove, getNextLevelXp } from '../engine/state.js';
import { renderMiniPortraitCanvas, renderMiniCrestCanvas } from '../render/portraits.js';

function openModal(overlay, html, wide = false) {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `<div class="modal-card ${wide ? 'wide' : ''}">${html}</div>`;
}

export function closeModal(overlay) {
  overlay.classList.add('hidden');
  overlay.innerHTML = '';
}

export function showChestModal(overlay, chest, onChoose) {
  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">🧰 ${t('chestTitle')}</div>
    </div>
    <div class="modal-body">
      <p>${t('chestSub')}</p>
      <button type="button" class="choice-option" data-choice="gold">
        <div>
          <strong>🪙 ${t('chestGoldOpt', { gold: chest.gold })}</strong>
          <small>${t('chestGoldSub')}</small>
        </div>
        <span>→</span>
      </button>
      <button type="button" class="choice-option" data-choice="xp">
        <div>
          <strong>⭐ ${t('chestXpOpt', { xp: chest.xp })}</strong>
          <small>${t('chestXpSub')}</small>
        </div>
        <span>→</span>
      </button>
    </div>
  `);

  overlay.querySelectorAll('[data-choice]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(overlay);
      onChoose(btn.dataset.choice);
    });
  });
}

export function showLevelUpModal(overlay, hero, offer, onChoose) {
  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">⬆️ ${t('levelUpTitle', { n: offer.level })}</div>
    </div>
    <div class="modal-body">
      <p>${t('levelUpSub', { name: t(`hero_${hero.defId}`), stat: t(`stat${offer.gainedStat === 'spellPower' ? 'Pwr' : offer.gainedStat === 'knowledge' ? 'Knw' : offer.gainedStat === 'attack' ? 'Atk' : 'Def'}`) })}</p>
      ${offer.choices.map((ch, idx) => {
        const sk = SKILLS[ch.skillId];
        const tierLabel = t(`skillTier_${ch.nextLevel}`);
        const skillName = t(`skill_${ch.skillId}`);
        const label = ch.isUpgrade
          ? t('upgradeSkill', { name: skillName, tier: tierLabel })
          : t('learnSkill', { name: skillName, tier: tierLabel });
        return `
          <button type="button" class="choice-option" data-idx="${idx}">
            <div>
              <strong>${sk ? sk.icon : '✨'} ${label}</strong>
              <small>${tierLabel} — ${skillName}</small>
            </div>
            <span>→</span>
          </button>
        `;
      }).join('')}
    </div>
  `);

  overlay.querySelectorAll('[data-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      closeModal(overlay);
      onChoose(offer.choices[idx]);
    });
  });
}

export function showHeroSheetModal(overlay, state, hero, { onCastTownPortal } = {}) {
  const eff = getHeroEffectiveStats(hero);
  const maxMana = getHeroMaxMana(hero);
  const maxMove = getHeroMaxMove(hero, state.totalWeeks);
  const spec = getHeroSpecialty(hero);
  const slots = [];
  for (let i = 0; i < 5; i++) slots.push(hero.army[i] || null);

  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">${t(`hero_${hero.defId}`)}</div>
      <button type="button" class="mini-icon-btn" id="modalCloseX">✕</button>
    </div>
    <div class="modal-body">
      <div class="hero-sheet-top">
        <canvas width="96" height="96" id="sheetPortrait"></canvas>
        <div>
          <div style="font-weight:900;font-size:15px;color:#fde68a">${t(`fac_${hero.factionId}`)} · ${t(`heroClass_${hero.heroClass}`)}</div>
          ${spec ? `<div style="color:#a7f3d0;font-size:12px;font-weight:700">★ ${t('specLabel')}: ${t(spec.descKey)}</div>` : ''}
          <div style="color:#d6c39e;font-size:13px">${t('levelLabel', { n: hero.level })} · ${t('xpLabel', { cur: hero.xp, next: getNextLevelXp(hero.level) })}</div>
          <div style="color:#7dd3fc;font-size:13px">${t('manaLabel', { cur: hero.mana, max: maxMana })}</div>
          <div style="color:#86efac;font-size:13px">${t('moveLabel', { cur: hero.movePoints, max: maxMove })}</div>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">${t('statAtk')}</div><div class="stat-num">${eff.attack}</div></div>
        <div class="stat-box"><div class="stat-label">${t('statDef')}</div><div class="stat-num">${eff.defense}</div></div>
        <div class="stat-box"><div class="stat-label">${t('statPwr')}</div><div class="stat-num">${eff.spellPower}</div></div>
        <div class="stat-box"><div class="stat-label">${t('statKnw')}</div><div class="stat-num">${eff.knowledge}</div></div>
      </div>

      <div class="section-label">${t('armyLabel')}</div>
      <div class="army-grid">
        ${slots.map(s => {
          if (!s) return `<div class="army-slot empty">—</div>`;
          const def = getCreatureDef(s.unitId, s.upgraded);
          return `<div class="army-slot"><span class="stack-qty">${s.qty}×</span><span class="stack-name">${def ? t(`unit_${def.id}`) : s.unitId}</span></div>`;
        }).join('')}
      </div>

      <div class="section-label">${t('skillsLabel')}</div>
      <div class="tag-list">
        ${hero.skills.length ? hero.skills.map(sk => {
          const def = SKILLS[sk.id];
          return `<span class="info-tag">${def ? def.icon : '✨'} ${t(`skillTier_${sk.level}`)} ${t(`skill_${sk.id}`)}</span>`;
        }).join('') : `<span class="info-tag">${t('noneYet')}</span>`}
      </div>

      <div class="section-label">${t('artifactsLabel')}</div>
      <div class="tag-list">
        ${hero.artifacts.length ? hero.artifacts.map(aId => {
          const a = getArtifactDef(aId);
          return `<span class="info-tag">${a ? a.icon : '✨'} ${t(`art_${aId}`)}</span>`;
        }).join('') : `<span class="info-tag">${t('noneYet')}</span>`}
      </div>

      <div class="section-label">${t('spellsLabel')}</div>
      <div class="tag-list">
        ${hero.spells.length ? hero.spells.map(spId => {
          const sp = getSpellDef(spId);
          if (spId === 'townPortal' && onCastTownPortal) {
            const canCast = hero.mana >= (sp ? sp.mana : 14);
            return `<button type="button" class="info-tag trade-art-btn" id="castTownPortalBtn" ${canCast ? '' : 'disabled'}>${sp ? sp.icon : '🏰'} ${t(`spell_${spId}`)} (${sp ? sp.mana : 14})</button>`;
          }
          return `<span class="info-tag">${sp ? sp.icon : '✨'} ${t(`spell_${spId}`)} (${sp ? sp.mana : 0})</span>`;
        }).join('') : `<span class="info-tag">${t('noneYet')}</span>`}
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="panel-btn btn-gold" id="modalCloseBtn">${t('close')}</button>
    </div>
  `, true);

  renderMiniPortraitCanvas(overlay.querySelector('#sheetPortrait'), hero.portrait);
  overlay.querySelector('#castTownPortalBtn')?.addEventListener('click', () => {
    closeModal(overlay);
    onCastTownPortal();
  });
  overlay.querySelector('#modalCloseX')?.addEventListener('click', () => closeModal(overlay));
  overlay.querySelector('#modalCloseBtn')?.addEventListener('click', () => closeModal(overlay));
}

export function showCastleOverviewModal(overlay, castle) {
  const fac = getFaction(castle.factionId);
  const poolsHtml = fac.creatures.map(c => {
    const qty = castle.pools[c.tier] || 0;
    return `<span class="info-tag">T${c.tier} ${t(`unit_${c.id}`)}: <strong>${qty}</strong></span>`;
  }).join('');

  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title" style="display:flex;align-items:center;gap:10px">
        <canvas width="36" height="36" id="castleCrest"></canvas>
        <span>${t(castle.nameKey)}</span>
      </div>
      <button type="button" class="mini-icon-btn" id="modalCloseX">✕</button>
    </div>
    <div class="modal-body">
      <div class="callout-banner">${t('castleOverviewSub')}</div>
      <div class="section-label">${t('castleBuildings')}</div>
      <div class="tag-list">
        ${castle.buildings.map(b => `<span class="info-tag">✓ ${b}</span>`).join('')}
      </div>
      <div class="section-label">${t('castlePools')}</div>
      <div class="tag-list">${poolsHtml}</div>
    </div>
    <div class="modal-footer">
      <button type="button" class="panel-btn btn-gold" id="modalCloseBtn">${t('close')}</button>
    </div>
  `);

  renderMiniCrestCanvas(overlay.querySelector('#castleCrest'), castle.factionId);
  overlay.querySelector('#modalCloseX')?.addEventListener('click', () => closeModal(overlay));
  overlay.querySelector('#modalCloseBtn')?.addEventListener('click', () => closeModal(overlay));
}

export function showEncounterModal(overlay, state, interaction, { onRetreat, onPreviewResolve }) {
  let heading = t('encounterTitle');
  if (interaction.targetType === 'monster') {
    heading = t('encounterMonster', { qty: interaction.qty, name: t(`unit_${interaction.unitId}`) });
  } else if (interaction.targetType === 'enemyHero') {
    const target = state.heroes.find(h => h.id === interaction.targetHeroId);
    heading = t('encounterEnemyHero', { name: target ? t(`hero_${target.defId}`) : '?' });
  } else if (interaction.targetType === 'castle') {
    const c = state.map.castles.find(x => x.id === interaction.castleId);
    heading = t('encounterCastle', { name: c ? t(c.nameKey) : '?' });
  }

  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">⚔️ ${t('encounterTitle')}</div>
    </div>
    <div class="modal-body">
      <div style="font-size:17px;font-weight:900;color:#fde68a">${heading}</div>
      <div class="callout-banner">${t('encounterSub')}</div>
    </div>
    <div class="modal-footer">
      <button type="button" class="panel-btn btn-gray" id="encBackBtn">${t('encounterRetreat')}</button>
      ${interaction.targetType === 'monster' ? `<button type="button" class="panel-btn btn-green" id="encAutoBtn">${t('encounterAutoPreview')}</button>` : ''}
    </div>
  `);

  overlay.querySelector('#encBackBtn')?.addEventListener('click', () => {
    closeModal(overlay);
    if (onRetreat) onRetreat();
  });
  overlay.querySelector('#encAutoBtn')?.addEventListener('click', () => {
    closeModal(overlay);
    if (onPreviewResolve) onPreviewResolve();
  });
}

export function showPassDeviceModal(overlay, player, onReady) {
  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">📱 ${t('passDeviceTitle')}</div>
    </div>
    <div class="modal-body" style="text-align:center;padding:24px 18px">
      <p style="font-size:16px">${t('passDeviceSub', { n: player.id + 1, fac: t(`fac_${player.factionId}`) })}</p>
    </div>
    <div class="modal-footer" style="justify-content:center">
      <button type="button" class="panel-btn btn-gold" id="passReadyBtn">
        ${t('passDeviceBtn', { n: player.id + 1 })}
      </button>
    </div>
  `);
  overlay.querySelector('#passReadyBtn')?.addEventListener('click', () => {
    closeModal(overlay);
    onReady();
  });
}

export function showSaveLoadModal(overlay, { canSave, slots, autoMeta }, { onSaveSlot, onLoadSlot, onDeleteSlot, onLoadAuto, onMainMenu }) {
  const fmtMeta = (m) => m
    ? `${m.mode === 'campaign' ? `M${(m.missionIndex ?? 0) + 1}` : t(`scen_${m.scenarioId}`)} · ${t('calendarShort', { m: m.month, w: m.week, d: m.day })} · ${t(`fac_${m.factionId}`)}`
    : t('saveSlotEmpty');

  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">💾 ${t('saveLoadTitle')}</div>
      <button type="button" class="mini-icon-btn" id="slCloseX">✕</button>
    </div>
    <div class="modal-body">
      ${autoMeta ? `
        <div class="save-slot-row">
          <div><strong>${t('autoSaveLabel')}</strong><br><small>${fmtMeta(autoMeta)}</small></div>
          <button type="button" class="hud-btn btn-accent" id="slLoadAuto">${t('loadAction')}</button>
        </div>
      ` : ''}
      ${slots.map(s => `
        <div class="save-slot-row">
          <div><strong>${t('saveSlotLabel', { n: s.slot })}</strong><br><small>${fmtMeta(s.meta)}</small></div>
          <div class="slot-action-btns">
            ${canSave ? `<button type="button" class="hud-btn btn-move" data-save-slot="${s.slot}">${t('saveAction')}</button>` : ''}
            ${s.meta ? `<button type="button" class="hud-btn btn-accent" data-load-slot="${s.slot}">${t('loadAction')}</button>` : ''}
            ${s.meta ? `<button type="button" class="hud-btn btn-red" data-del-slot="${s.slot}">🗑️</button>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
    <div class="modal-footer">
      ${onMainMenu ? `<button type="button" class="panel-btn btn-gray" id="slMenuBtn">${t('mainMenuBtn')}</button>` : ''}
      <button type="button" class="panel-btn btn-gold" id="slCloseBtn">${t('close')}</button>
    </div>
  `);

  overlay.querySelector('#slCloseX')?.addEventListener('click', () => closeModal(overlay));
  overlay.querySelector('#slCloseBtn')?.addEventListener('click', () => closeModal(overlay));
  overlay.querySelector('#slMenuBtn')?.addEventListener('click', () => { closeModal(overlay); onMainMenu(); });
  overlay.querySelector('#slLoadAuto')?.addEventListener('click', () => { closeModal(overlay); onLoadAuto(); });
  overlay.querySelectorAll('[data-save-slot]').forEach(btn => {
    btn.addEventListener('click', () => onSaveSlot(Number(btn.dataset.saveSlot)));
  });
  overlay.querySelectorAll('[data-load-slot]').forEach(btn => {
    btn.addEventListener('click', () => { closeModal(overlay); onLoadSlot(Number(btn.dataset.loadSlot)); });
  });
  overlay.querySelectorAll('[data-del-slot]').forEach(btn => {
    btn.addEventListener('click', () => onDeleteSlot(Number(btn.dataset.delSlot)));
  });
}

export function showCeremonyModal(overlay, info, { onNextMission, onRetry, onMainMenu }) {
  openModal(overlay, `
    <div class="modal-header">
      <div class="modal-title">${info.victory ? '🏆 ' + t('ceremonyVictory') : '🌅 ' + t('ceremonyDefeat')}</div>
    </div>
    <div class="modal-body" style="padding:10px 14px">
      <canvas id="ceremonyCanvas" width="660" height="320" style="width:100%;height:auto;border-radius:12px;display:block"></canvas>
      ${info.praiseText ? `<div class="callout-banner" style="margin-top:8px"><strong>${t('councilSpeaker')}:</strong> “${info.praiseText}”</div>` : ''}
    </div>
    <div class="modal-footer" style="justify-content:center">
      ${info.hasNextMission && info.victory ? `<button type="button" class="panel-btn btn-green" id="cerNextBtn">${t('nextMissionBtn')} →</button>` : ''}
      ${!info.victory && info.isCampaign ? `<button type="button" class="panel-btn btn-gold" id="cerRetryBtn">${t('tryAgainBtn')}</button>` : ''}
      <button type="button" class="panel-btn btn-blue" id="cerMenuBtn">${t('mainMenuBtn')}</button>
    </div>
  `, true);

  overlay.querySelector('#cerNextBtn')?.addEventListener('click', () => { closeModal(overlay); onNextMission?.(); });
  overlay.querySelector('#cerRetryBtn')?.addEventListener('click', () => { closeModal(overlay); onRetry?.(); });
  overlay.querySelector('#cerMenuBtn')?.addEventListener('click', () => { closeModal(overlay); onMainMenu?.(); });
}
