// Main entry point: wires i18n, audio, screens, camera, input, RAF loop,
// adventure movement animations, and Stage 1 modals.

import { getLang, setLang, onLangChange, t } from './i18n.js';
import { sound } from './audio.js';
import { getFaction } from './data/factions.js';
import { getScenarioDef } from './data/maps.js';
import {
  createSkirmishGame,
  getActivePlayer,
  getHeroById,
  getHeroAt,
  getPlayerHeroes,
  getPlayerCastles,
  endPlayerTurn,
  evaluateVictoryState,
} from './engine/state.js';
import { findPath } from './engine/pathfinding.js';
import {
  updateFog,
  executeHeroPath,
  resolveChestChoice,
  applyLevelUpChoice,
  digForArtifact,
} from './engine/adventure.js';
import { runAiPlayerTurn } from './engine/ai.js';
import {
  CAMPAIGN_MISSIONS,
  createCampaignMissionGame,
  extractCarryHero,
} from './engine/campaign.js';
import {
  saveAuto,
  loadAuto,
  hasAutoSave,
  getAutoSaveMeta,
  saveSlot,
  loadSlot,
  deleteSlot,
  listSaveSlots,
  loadCampaignProgress,
  saveCampaignProgress,
} from './storage.js';
import { ViewportCamera } from './render/canvas.js';
import { renderAdventureMap, renderMinimap } from './render/mapRenderer.js';
import { renderTitleScreen, renderSetupScreen, renderCampaignSelectScreen } from './render/screens.js';
import { renderCeremonyCanvas } from './render/ceremony.js';
import { renderHud, hideHud, showToast } from './ui/hud.js';
import {
  showChestModal,
  showLevelUpModal,
  showHeroSheetModal,
  showPassDeviceModal,
  showSaveLoadModal,
  showCeremonyModal,
  closeModal,
} from './ui/modals.js';
import { applyCastleVisitEffects } from './engine/castle.js';
import {
  openTownScreen,
  closeTownScreen,
  isTownOpen,
  cycleActiveTown,
  renderActiveTownFrame,
  showHeroTradeModal,
} from './ui/townModal.js';
import { createCombatState } from './engine/combat.js';
import {
  openCombatScreen,
  isCombatOpen,
  renderActiveCombatFrame,
} from './ui/combatModal.js';
import { showTileTooltip, hideTooltip } from './ui/tooltips.js';

const els = {
  homeLink: document.getElementById('homeLink'),
  barTitle: document.getElementById('barTitle'),
  topMuteBtn: document.getElementById('topMuteBtn'),
  langToggle: document.getElementById('langToggle'),
  gameCanvas: document.getElementById('gameCanvas'),
  minimapCanvas: document.getElementById('minimapCanvas'),
  minimapContainer: document.getElementById('minimapContainer'),
  minimapTitle: document.getElementById('minimapTitle'),
  minimapCloseBtn: document.getElementById('minimapCloseBtn'),
  resourceBar: document.getElementById('topResourceBar'),
  bottomBar: document.getElementById('bottomActionBar'),
  toastContainer: document.getElementById('toastContainer'),
  screenOverlay: document.getElementById('screenOverlay'),
  modalOverlay: document.getElementById('modalOverlay'),
  tooltipPopover: document.getElementById('tooltipPopover'),
};

const camera = new ViewportCamera(els.gameCanvas);
const minimapCtx = els.minimapCanvas.getContext('2d');

let appScreen = 'title'; // 'title' | 'setup' | 'campaign' | 'game'
let state = null;
let minimapOpen = window.innerWidth >= 700;
let campaignProgress = loadCampaignProgress();
let selectedMissionIdx = 0;
let selectedBonusIdx = 0;
let activeCeremony = null;
let aiTurnInProgress = false;

const setupState = {
  mode: 'skirmish',
  scenarioId: 'aloha_cove',
  difficulty: 'normal',
  players: [
    { factionId: 'ohana', heroId: 'lilo', isAI: false },
    { factionId: 'hamsterviel', heroId: 'hamsterviel', isAI: true },
    { factionId: 'federation', heroId: 'captainGantu', isAI: true },
    { factionId: 'experiments', heroId: 'stitch626', isAI: true },
  ],
};

const uiState = {
  animHero: null, // { heroId, steps, idx, progress, wx, wy, onComplete }
};

function syncStaticChrome() {
  document.title = t('gameTitle');
  els.homeLink.textContent = t('gamesLink');
  els.barTitle.textContent = t('gameTitle');
  els.minimapTitle.textContent = t('minimap');
  els.topMuteBtn.textContent = sound.isMuted() ? '🔇' : '🔊';
  els.langToggle.querySelectorAll('button[data-lang]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === getLang());
  });
}

function openSaveLoadModal(canSave) {
  showSaveLoadModal(els.modalOverlay, {
    canSave,
    slots: listSaveSlots(),
    autoMeta: getAutoSaveMeta(),
  }, {
    onSaveSlot(slot) {
      if (!state) return;
      saveSlot(slot, state);
      sound.pickup();
      showToast(els.toastContainer, t('toastSavedSlot', { n: slot }));
      openSaveLoadModal(canSave);
    },
    onLoadSlot(slot) {
      const loaded = loadSlot(slot);
      if (loaded) adoptLoadedGame(loaded);
    },
    onDeleteSlot(slot) {
      deleteSlot(slot);
      sound.click();
      openSaveLoadModal(canSave);
    },
    onLoadAuto() {
      const loaded = loadAuto();
      if (loaded) adoptLoadedGame(loaded);
    },
    onMainMenu: canSave ? () => {
      activeCeremony = null;
      appScreen = 'title';
      refreshView();
    } : null,
  });
}

function adoptLoadedGame(loaded) {
  state = loaded;
  activeCeremony = null;
  aiTurnInProgress = false;
  window.__HEROES_EARTH_STATE__ = state;
  camera.setMapSize(state.map.width, state.map.height);
  const h = getHeroById(state, state.selectedHeroId);
  if (h) camera.centerOnTile(h.x, h.y, false);
  appScreen = 'game';
  minimapOpen = window.innerWidth >= 700;
  sound.day();
  refreshView();
  if (!checkGameEndAndCelebrate() && getActivePlayer(state).isAI) {
    aiTurnInProgress = true;
    showToast(els.toastContainer, t('toastAiTurn', { fac: t(`fac_${getActivePlayer(state).factionId}`) }));
    setTimeout(() => runPendingAiTurns(null, state.players.length + 1), 150);
  }
}

function checkGameEndAndCelebrate() {
  if (!state || activeCeremony) return false;
  const end = evaluateVictoryState(state);
  if (!end.ended) return false;

  const isCampaign = state.mode === 'campaign';
  const mainPlayerId = isCampaign ? 0 : (end.winnerId ?? 0);
  const mainPlayer = state.players[mainPlayerId] || state.players[0];
  const leadHero = getPlayerHeroes(state, mainPlayerId)[0] || state.heroes.find(h => h.owner === mainPlayerId);
  const missionIdx = state.campaign ? state.campaign.missionIndex : 0;

  if (isCampaign && end.victory) {
    campaignProgress.completed[missionIdx] = true;
    if (missionIdx + 1 < CAMPAIGN_MISSIONS.length) {
      campaignProgress.unlocked[missionIdx + 1] = true;
    }
    if (leadHero) campaignProgress.carryHero = extractCarryHero(leadHero);
    saveCampaignProgress(campaignProgress);
  }

  const info = {
    victory: Boolean(end.victory),
    isCampaign,
    factionId: mainPlayer.factionId,
    portrait: leadHero ? leadHero.portrait : 'stitch626',
    days: state.totalDays,
    castles: getPlayerCastles(state, mainPlayerId).length,
    heroLevel: leadHero ? leadHero.level : 1,
    artifacts: leadHero ? leadHero.artifacts.length : 0,
    hasNextMission: isCampaign && missionIdx + 1 < CAMPAIGN_MISSIONS.length,
    praiseText: isCampaign && end.victory ? t(CAMPAIGN_MISSIONS[missionIdx].praiseKey) : '',
  };

  activeCeremony = info;
  sound[end.victory ? 'week' : 'error']();
  showCeremonyModal(els.modalOverlay, info, {
    onNextMission() {
      activeCeremony = null;
      selectedMissionIdx = Math.min(CAMPAIGN_MISSIONS.length - 1, missionIdx + 1);
      selectedBonusIdx = 0;
      appScreen = 'campaign';
      refreshView();
    },
    onRetry() {
      activeCeremony = null;
      startCampaignMission(missionIdx, selectedBonusIdx);
    },
    onMainMenu() {
      activeCeremony = null;
      appScreen = 'title';
      refreshView();
    },
  });
  return true;
}

function startCampaignMission(missionIdx, bonusIdx) {
  state = createCampaignMissionGame(missionIdx, bonusIdx, campaignProgress);
  activeCeremony = null;
  window.__HEROES_EARTH_STATE__ = state;
  camera.setMapSize(state.map.width, state.map.height);
  const startHero = getHeroById(state, state.selectedHeroId);
  if (startHero) camera.centerOnTile(startHero.x, startHero.y, false);
  appScreen = 'game';
  minimapOpen = window.innerWidth >= 700;
  saveAuto(state);
  refreshView();
  showToast(els.toastContainer, `M${missionIdx + 1}: ${t(`campTitle_${CAMPAIGN_MISSIONS[missionIdx].id}`)}`);
}

function refreshView() {
  syncStaticChrome();
  if (appScreen === 'title') {
    hideHud(els);
    const slots = listSaveSlots();
    const hasAnySave = slots.some(s => Boolean(s.meta));
    renderTitleScreen(els.screenOverlay, {
      hasAuto: hasAutoSave(),
      hasAnySave,
      campaignCompletedCount: (campaignProgress.completed || []).filter(Boolean).length,
      onContinueAuto() {
        sound.unlock();
        const loaded = loadAuto();
        if (loaded) adoptLoadedGame(loaded);
      },
      onOpenLoad() {
        sound.click();
        openSaveLoadModal(false);
      },
      onPickMode(mode) {
        sound.click();
        if (mode === 'campaign') {
          campaignProgress = loadCampaignProgress();
          appScreen = 'campaign';
          refreshView();
          return;
        }
        setupState.mode = mode;
        setupState.players[1].isAI = mode !== 'hotseat';
        appScreen = 'setup';
        refreshView();
      },
    });
  } else if (appScreen === 'campaign') {
    hideHud(els);
    renderCampaignSelectScreen(els.screenOverlay, campaignProgress, selectedMissionIdx, selectedBonusIdx, {
      onSelectMission(idx) {
        sound.click();
        selectedMissionIdx = idx;
        selectedBonusIdx = 0;
        refreshView();
      },
      onSelectBonus(bi) {
        sound.click();
        selectedBonusIdx = bi;
        refreshView();
      },
      onStartMission() {
        sound.unlock();
        sound.day();
        startCampaignMission(selectedMissionIdx, selectedBonusIdx);
      },
      onBack() {
        sound.click();
        appScreen = 'title';
        refreshView();
      },
    });
  } else if (appScreen === 'setup') {
    hideHud(els);
    renderSetupScreen(els.screenOverlay, setupState, {
      onUpdate(patch) {
        sound.click();
        if (patch.scenarioId) setupState.scenarioId = patch.scenarioId;
        if (patch.difficulty) setupState.difficulty = patch.difficulty;
        if (patch.playerFaction) {
          const p = setupState.players[patch.playerFaction.idx];
          p.factionId = patch.playerFaction.factionId;
          p.heroId = getFaction(p.factionId).heroes[0].id;
        }
        if (patch.playerHero) {
          setupState.players[patch.playerHero.idx].heroId = patch.playerHero.heroId;
        }
        refreshView();
      },
      onBack() {
        sound.click();
        appScreen = 'title';
        refreshView();
      },
      onStart() {
        sound.unlock();
        sound.day();
        startGame();
      },
    });
  } else if (appScreen === 'game' && state) {
    els.screenOverlay.classList.add('hidden');
    els.screenOverlay.innerHTML = '';
    els.minimapContainer.classList.toggle('hidden', !minimapOpen);
    renderHud(state, els, hudCallbacks);
  }
}

function startGame() {
  const scen = getScenarioDef(setupState.scenarioId);
  const configs = setupState.players.slice(0, scen.defaultPlayers).map((p, idx) => ({
    ...p,
    isAI: setupState.mode === 'hotseat' ? idx >= 2 : idx >= 1,
  }));

  state = createSkirmishGame({
    scenarioId: scen.id,
    difficulty: setupState.difficulty,
    players: configs,
    mode: setupState.mode,
  });

  // Expose live state handle strictly for debugging/inspection
  window.__HEROES_EARTH_STATE__ = state;

  state.players.forEach(p => updateFog(state, p.id));
  camera.setMapSize(state.map.width, state.map.height);
  const startHero = getHeroById(state, state.selectedHeroId);
  if (startHero) camera.centerOnTile(startHero.x, startHero.y, false);

  appScreen = 'game';
  minimapOpen = window.innerWidth >= 700;
  refreshView();
  showToast(els.toastContainer, t('toastTurnStart', { n: 1, fac: t(`fac_${state.players[0].factionId}`) }));
}

function processPendingLevelUps(onDone = null) {
  if (!state || state.pendingLevelUps.length === 0) {
    if (onDone) onDone();
    return;
  }
  const offer = state.pendingLevelUps[0];
  const hero = getHeroById(state, offer.heroId);
  if (!hero) {
    state.pendingLevelUps.shift();
    processPendingLevelUps(onDone);
    return;
  }
  sound.levelUp();
  showLevelUpModal(els.modalOverlay, hero, offer, (choice) => {
    applyLevelUpChoice(hero, choice);
    state.pendingLevelUps.shift();
    refreshView();
    processPendingLevelUps(onDone);
  });
}

function openCastleModal(castleId) {
  if (!state) return;
  state.selectedCastleId = castleId;
  sound.open();
  openTownScreen(els.modalOverlay, state, castleId, {
    onClick: () => sound.click(),
    onChange: () => refreshView(),
    onSelectCastle(nextId) {
      const next = state.map.castles.find(c => c.id === nextId);
      if (next) camera.centerOnTile(next.x, next.y, true);
      refreshView();
    },
    onBuild(res) {
      sound.build();
      showToast(els.toastContainer, t('toastCastleBuilt', { name: t(`bld_${res.buildingId}`) }));
      if (res.learnedSpells && res.learnedSpells.length > 0) {
        showToast(els.toastContainer, t('toastCastleSpells', { list: res.learnedSpells.map(id => t(`spell_${id}`)).join(', ') }));
      }
    },
    onRecruit(res) {
      sound.pickup();
      showToast(els.toastContainer, t('toastRecruited', { qty: res.qty, name: t(`unit_${res.unit.id}`) }));
    },
    onUpgrade(res) {
      sound.shrine();
      showToast(els.toastContainer, t('toastUpgraded', { name: t(`unit_${res.toDef.id}`) }));
    },
    onHire(res) {
      sound.chest();
      showToast(els.toastContainer, t('toastHeroHired', { name: t(`hero_${res.hero.defId}`) }));
    },
    onTrade(res) {
      sound.pickup();
      showToast(els.toastContainer, t('toastTraded', {
        spent: res.spent,
        sell: t(`res_${res.sellRes}`),
        gained: res.gained,
        buy: t(`res_${res.buyRes}`),
      }));
    },
    onError(reason) {
      sound.error();
      showToast(els.toastContainer, t(`err_${reason}`));
    },
  });
}

function handleInteractionResult(res, hero) {
  if (!res) return;
  switch (res.type) {
    case 'resource':
      sound.pickup();
      showToast(els.toastContainer, t('toastPickedResource', { amount: res.amount, res: t(`res_${res.resource}`) }));
      break;
    case 'mine':
      sound.mine();
      showToast(els.toastContainer, t('toastMineCaptured', { res: t(`res_${res.resource}`), inc: res.income }));
      break;
    case 'chest':
      sound.chest();
      showChestModal(els.modalOverlay, res, (choice) => {
        const resolved = resolveChestChoice(state, hero.id, res.objectId, choice);
        if (resolved && resolved.choice === 'gold') {
          showToast(els.toastContainer, t('toastPickedResource', { amount: resolved.gold, res: t('res_gold') }));
        } else if (resolved) {
          showToast(els.toastContainer, `+${resolved.xp} XP`);
        }
        refreshView();
        processPendingLevelUps();
      });
      break;
    case 'artifact':
      sound.chest();
      showToast(els.toastContainer, t('toastArtifactFound', { name: t(`art_${res.artifactId}`) }));
      break;
    case 'watchtower':
      sound.shrine();
      showToast(els.toastContainer, t('toastWatchtower'));
      break;
    case 'windmill':
      sound.pickup();
      showToast(els.toastContainer, t('toastWindmill', { amount: res.amount, res: t(`res_${res.resource}`) }));
      break;
    case 'windmillEmpty':
      showToast(els.toastContainer, t('toastWindmillEmpty'));
      break;
    case 'shrine':
      sound.shrine();
      showToast(els.toastContainer, t('toastShrine', { n: res.amount, stat: t(`stat${res.stat === 'spellPower' ? 'Pwr' : res.stat === 'knowledge' ? 'Knw' : res.stat === 'attack' ? 'Atk' : 'Def'}`) }));
      break;
    case 'shrineVisited':
      showToast(els.toastContainer, t('toastShrineVisited'));
      break;
    case 'fountain':
      sound.shrine();
      showToast(els.toastContainer, t('toastFountain'));
      break;
    case 'stables':
      sound.pickup();
      showToast(els.toastContainer, t('toastStables'));
      break;
    case 'spellLearned':
      sound.shrine();
      showToast(els.toastContainer, t('toastSpellLearned', { name: t(`spell_${res.spellId}`) }));
      break;
    case 'spellKnown':
      showToast(els.toastContainer, t('toastSpellKnown', { name: t(`spell_${res.spellId}`) }));
      break;
    case 'spellWisdom':
      sound.error();
      showToast(els.toastContainer, t('toastSpellWisdom', { name: t(`spell_${res.spellId}`) }));
      break;
    case 'dwellingJoined':
      sound.pickup();
      showToast(els.toastContainer, t('toastDwellingJoined', { qty: res.qty, name: t(`unit_${res.unitId}`) }));
      break;
    case 'dwellingFull':
      sound.error();
      showToast(els.toastContainer, t('toastDwellingFull', { name: t(`unit_${res.unitId}`) }));
      break;
    case 'dwellingEmpty':
      showToast(els.toastContainer, t('toastDwellingEmpty'));
      break;
    case 'obelisk':
      sound.shrine();
      showToast(els.toastContainer, t('toastObelisk', { cur: res.cur, total: res.total }));
      break;
    case 'obeliskDone':
      showToast(els.toastContainer, t('toastObeliskDone'));
      break;
    case 'pod':
      sound.chest();
      showToast(els.toastContainer, t('toastPodFound', { cur: res.cur, total: res.total }));
      checkGameEndAndCelebrate();
      break;
    case 'portal':
      sound.shrine();
      camera.centerOnTile(res.toX, res.toY, true);
      showToast(els.toastContainer, t('toastPortal'));
      break;
    case 'castleOpen': {
      if (res.learnedSpells && res.learnedSpells.length > 0) {
        showToast(els.toastContainer, t('toastCastleSpells', { list: res.learnedSpells.map(id => t(`spell_${id}`)).join(', ') }));
      }
      if (res.manaRefilled) {
        showToast(els.toastContainer, t('toastManaRefilled'));
      }
      openCastleModal(res.castleId);
      break;
    }
    case 'heroTrade': {
      sound.open();
      const heroA = getHeroById(state, res.heroAId);
      const heroB = getHeroById(state, res.heroBId);
      if (heroA && heroB) {
        showHeroTradeModal(els.modalOverlay, state, heroA, heroB, {
          onClick: () => sound.click(),
          onChange: () => refreshView(),
          onError(reason) {
            sound.error();
            showToast(els.toastContainer, t(`err_${reason}`));
          },
        });
      }
      break;
    }
    case 'encounter': {
      sound.error();
      const terrainId = state.map.tiles[hero.y]?.[hero.x] || 'grass';
      let defenderHero = null;
      let defenderCastle = null;
      let defenderArmy = null;

      if (res.targetType === 'monster') {
        defenderArmy = [{ unitId: res.unitId, qty: res.qty, upgraded: false }];
      } else if (res.targetType === 'enemyHero') {
        defenderHero = getHeroById(state, res.targetHeroId);
      } else if (res.targetType === 'castle') {
        defenderCastle = state.map.castles.find(c => c.id === res.castleId) || null;
        if (defenderCastle) {
          defenderHero = getHeroAt(state, defenderCastle.entranceX, defenderCastle.entranceY);
          if (defenderHero && defenderHero.owner === hero.owner) defenderHero = null;
        }
      }

      const combat = createCombatState({
        gameState: state,
        attackerHero: hero,
        defenderHero,
        defenderCastle,
        defenderArmy,
        terrainId,
        seed: (state.seed || 1337) + state.totalDays * 97 + hero.x * 13 + hero.y,
      });

      openCombatScreen(els.modalOverlay, state, combat, res, {
        onOpenScene: () => sound.setScene('combat'),
        onCloseScene: () => sound.setScene('adventure'),
        onClick: () => sound.click(),
        onStep: () => sound.step(),
        onShoot: () => sound.shoot(),
        onHit: () => sound.melee(),
        onSpell: (spId) => {
          if (spId === 'fireball' || spId === 'meteorShower') sound.fireball();
          else if (spId === 'chainLightning' || spId === 'lightningBolt') sound.lightning();
          else if (spId === 'cure' || spId === 'resurrection') sound.heal();
          else sound.shrine();
        },
        onError(reason) {
          sound.error();
          showToast(els.toastContainer, t(`err_${reason}`));
        },
        onComplete(finishedCombat) {
          if (finishedCombat.status === 'attackerWin') sound.victory();
          else sound.defeat();
          // Ensure selectedHeroId points to a living hero
          if (!getHeroById(state, state.selectedHeroId)) {
            const left = getPlayerHeroes(state, state.activePlayerIndex);
            state.selectedHeroId = left.length > 0 ? left[0].id : null;
          }
          refreshView();
          if (!checkGameEndAndCelebrate()) processPendingLevelUps();
        },
      });
      break;
    }
    default:
      break;
  }
}

function isHumanControlBlocked() {
  return !state || uiState.animHero || aiTurnInProgress || getActivePlayer(state).isAI;
}

function runPendingAiTurns(lastDayResult = null, safetyBudget = state ? state.players.length + 1 : 0) {
  if (!state || appScreen !== 'game') {
    aiTurnInProgress = false;
    return;
  }
  let lastDay = lastDayResult;
  while (getActivePlayer(state).isAI && safetyBudget > 0) {
    if (checkGameEndAndCelebrate()) {
      aiTurnInProgress = false;
      return;
    }
    const curAi = getActivePlayer(state);
    const aiRes = runAiPlayerTurn(state, curAi.id, { allowHumanInterrupt: true });
    if (checkGameEndAndCelebrate()) {
      aiTurnInProgress = false;
      return;
    }
    if (aiRes.humanDefendEncounter) {
      const enc = aiRes.humanDefendEncounter;
      const combat = createCombatState({
        gameState: state,
        attackerHero: enc.attackerHero,
        defenderHero: enc.defenderHero,
        defenderCastle: enc.defenderCastle,
        defenderArmy: enc.defenderArmy,
        terrainId: state.map.tiles[enc.attackerHero.y]?.[enc.attackerHero.x] || 'grass',
        seed: state.seed + state.totalDays * 53,
      });
      openCombatScreen(els.modalOverlay, state, combat, enc.context, {
        onOpenScene: () => sound.setScene('combat'),
        onCloseScene: () => sound.setScene('adventure'),
        onClick: () => sound.click(),
        onStep: () => sound.step(),
        onShoot: () => sound.shoot(),
        onHit: () => sound.melee(),
        onSpell: (spId) => {
          if (spId === 'fireball' || spId === 'meteorShower') sound.fireball();
          else if (spId === 'chainLightning' || spId === 'lightningBolt') sound.lightning();
          else if (spId === 'cure' || spId === 'resurrection') sound.heal();
          else sound.shrine();
        },
        onError: (r) => { sound.error(); showToast(els.toastContainer, t(`err_${r}`)); },
        onComplete(finishedCombat) {
          if (finishedCombat.status === 'defenderWin') sound.victory();
          else sound.defeat();
          // Stop a surviving attacker from immediately re-triggering the same tile battle
          if (enc.attackerHero && enc.attackerHero.alive) enc.attackerHero.movePoints = 0;
          refreshView();
          if (checkGameEndAndCelebrate()) {
            aiTurnInProgress = false;
            return;
          }
          processPendingLevelUps(() => runPendingAiTurns(lastDay, safetyBudget));
        },
      });
      return;
    }
    const r = endPlayerTurn(state);
    if (r.dayResult) lastDay = r.dayResult;
    safetyBudget--;
  }

  aiTurnInProgress = false;
  const nextPlayer = getActivePlayer(state);
  if (state.mode === 'hotseat') {
    showPassDeviceModal(els.modalOverlay, nextPlayer, () => {
      afterTurnHandover(nextPlayer, lastDay);
    });
  } else {
    afterTurnHandover(nextPlayer, lastDay);
  }
}

function performMoveSelectedHero() {
  if (isHumanControlBlocked()) return;
  const hero = getHeroById(state, state.selectedHeroId);
  if (!hero || hero.owner !== state.activePlayerIndex || !hero.pendingPath || hero.pendingPath.length === 0) return;
  if (hero.movePoints <= 0) {
    sound.error();
    showToast(els.toastContainer, t('toastNoMoves'));
    return;
  }

  const res = executeHeroPath(state, hero.id, true);
  if (res.movedSteps.length === 0) {
    sound.error();
    showToast(els.toastContainer, t('toastNoMoves'));
    refreshView();
    return;
  }

  uiState.animHero = {
    heroId: hero.id,
    steps: res.movedSteps,
    idx: 0,
    progress: 0,
    wx: res.movedSteps[0].fromX,
    wy: res.movedSteps[0].fromY,
    onComplete() {
      camera.centerOnTile(hero.x, hero.y, true);
      refreshView();
      handleInteractionResult(res.interaction, hero);
    },
  };
  sound.step();
}

const hudCallbacks = {
  onExecutePath: performMoveSelectedHero,
  onCycleHero() {
    if (isHumanControlBlocked()) return;
    sound.click();
    const list = getPlayerHeroes(state, state.activePlayerIndex);
    if (list.length === 0) return;
    const idx = list.findIndex(h => h.id === state.selectedHeroId);
    const next = list[(idx + 1) % list.length];
    state.selectedHeroId = next.id;
    camera.centerOnTile(next.x, next.y, true);
    refreshView();
  },
  onOpenCastle() {
    if (isHumanControlBlocked()) return;
    const castles = getPlayerCastles(state, state.activePlayerIndex);
    if (castles.length === 0) return;
    const selHero = getHeroById(state, state.selectedHeroId);
    const atGate = selHero ? castles.find(c => c.entranceX === selHero.x && c.entranceY === selHero.y) : null;
    const remembered = castles.find(c => c.id === state.selectedCastleId);
    const target = atGate || remembered || castles[0];
    camera.centerOnTile(target.x, target.y, true);
    openCastleModal(target.id);
  },
  onOpenHeroSheet(hero) {
    if (isHumanControlBlocked()) return;
    sound.open();
    showHeroSheetModal(els.modalOverlay, state, hero, {
      onCastTownPortal() {
        const castles = getPlayerCastles(state, hero.owner);
        const openCastle = castles.find(c => {
          const occ = getHeroAt(state, c.entranceX, c.entranceY);
          return !occ || occ.id === hero.id;
        });
        if (!openCastle) {
          sound.error();
          showToast(els.toastContainer, t('toastTownPortalBlocked'));
          return;
        }
        hero.mana = Math.max(0, hero.mana - 14);
        hero.x = openCastle.entranceX;
        hero.y = openCastle.entranceY;
        hero.pendingPath = null;
        updateFog(state, hero.owner);
        camera.centerOnTile(hero.x, hero.y, true);
        sound.shrine();
        showToast(els.toastContainer, t('toastTownPortal', { name: t(openCastle.nameKey) }));
        refreshView();
      },
    });
  },
  onDig() {
    if (isHumanControlBlocked()) return;
    const hero = getHeroById(state, state.selectedHeroId);
    if (!hero) return;
    const res = digForArtifact(state, hero.id);
    if (!res.ok) {
      sound.error();
      showToast(els.toastContainer, t('toastDigNeedFullMove'));
      return;
    }
    if (res.found) {
      sound.week();
      showToast(els.toastContainer, t('toastCrownFound'));
      refreshView();
      checkGameEndAndCelebrate();
    } else {
      sound.pickup();
      showToast(els.toastContainer, t('toastDigHint', { dir: res.dir }));
      refreshView();
    }
  },
  isMusicMuted: () => sound.isMusicMuted(),
  onToggleMusic() {
    const m = sound.toggleMusic();
    showToast(els.toastContainer, t(m ? 'musicOff' : 'musicOn'));
    refreshView();
  },
  onZoom(factor) {
    camera.setZoom(camera.zoom * factor);
  },
  onOpenSaveLoad() {
    sound.open();
    openSaveLoadModal(true);
  },
  onToggleMinimap() {
    sound.click();
    minimapOpen = !minimapOpen;
    els.minimapContainer.classList.toggle('hidden', !minimapOpen);
  },
  onEndTurn() {
    if (isHumanControlBlocked()) return;
    sound.day();
    hideTooltip(els.tooltipPopover);
    const result = endPlayerTurn(state);
    const active = result.activePlayer;

    // Run real smart Adventure AI on AI turns!
    if (active.isAI) {
      aiTurnInProgress = true;
      showToast(els.toastContainer, t('toastAiTurn', { fac: t(`fac_${active.factionId}`) }));
      setTimeout(() => runPendingAiTurns(result.dayResult, state.players.length + 1), 280);
      refreshView();
      return;
    }

    if (state.mode === 'hotseat') {
      showPassDeviceModal(els.modalOverlay, active, () => {
        afterTurnHandover(active, result.dayResult);
      });
    } else {
      afterTurnHandover(active, result.dayResult);
    }
  },
};

function afterTurnHandover(player, dayResult) {
  updateFog(state, player.id);
  if (checkGameEndAndCelebrate()) return;
  saveAuto(state);
  const hero = getHeroById(state, state.selectedHeroId);
  if (hero) camera.centerOnTile(hero.x, hero.y, true);
  if (dayResult) {
    if (dayResult.newWeek) {
      sound.week();
      showToast(els.toastContainer, t('toastNewWeek', {
        w: dayResult.week,
        theme: t(`weekTheme_${dayResult.weekThemeIndex}`),
      }), 'toast-week');
    } else {
      const report = dayResult.incomeReports.find(r => r.playerId === player.id);
      const goldGain = report ? report.income.gold : 0;
      showToast(els.toastContainer, t('toastNewDay', { d: dayResult.day, gold: goldGain }));
    }
  } else {
    showToast(els.toastContainer, t('toastTurnStart', { n: player.id + 1, fac: t(`fac_${player.factionId}`) }));
  }
  refreshView();
}

function handleTileTap(tx, ty) {
  if (appScreen !== 'game' || isHumanControlBlocked()) return;
  hideTooltip(els.tooltipPopover);
  const { width: w, height: h } = state.map;
  if (tx < 0 || ty < 0 || tx >= w || ty >= h) return;

  // Clicking a friendly hero selects it
  const clickedHero = getHeroAt(state, tx, ty);
  if (clickedHero && clickedHero.owner === state.activePlayerIndex) {
    sound.click();
    state.selectedHeroId = clickedHero.id;
    camera.centerOnTile(clickedHero.x, clickedHero.y, true);
    refreshView();
    return;
  }

  const sel = getHeroById(state, state.selectedHeroId);
  const clickedCastle = state.map.castles.find(c => c.owner === state.activePlayerIndex && c.x === tx && c.y === ty);
  if (clickedCastle && (!sel || sel.owner !== state.activePlayerIndex || (sel.x === clickedCastle.entranceX && sel.y === clickedCastle.entranceY))) {
    if (sel && sel.owner === state.activePlayerIndex) {
      const visit = applyCastleVisitEffects(clickedCastle, sel);
      if (visit.learnedSpells && visit.learnedSpells.length > 0) {
        showToast(els.toastContainer, t('toastCastleSpells', { list: visit.learnedSpells.map(id => t(`spell_${id}`)).join(', ') }));
      }
      if (visit.manaRefilled) {
        showToast(els.toastContainer, t('toastManaRefilled'));
      }
    }
    camera.centerOnTile(clickedCastle.x, clickedCastle.y, true);
    openCastleModal(clickedCastle.id);
    return;
  }
  if (!sel || sel.owner !== state.activePlayerIndex) return;

  // Second tap on existing path destination -> move!
  if (sel.pendingPath && sel.pendingPath.length > 0) {
    const last = sel.pendingPath[sel.pendingPath.length - 1];
    if (last.x === tx && last.y === ty) {
      performMoveSelectedHero();
      return;
    }
  }

  // First tap -> compute & preview path
  const path = findPath(state, sel, tx, ty);
  if (!path.reachable || path.steps.length === 0) {
    sound.error();
    showToast(els.toastContainer, t('toastCannotReach'));
    sel.pendingPath = null;
    refreshView();
    return;
  }

  sound.click();
  sel.pendingPath = path.steps;
  const maxTurn = path.steps[path.steps.length - 1].turnIndex + 1;
  showToast(els.toastContainer, maxTurn === 1 ? t('toastPathSet', { turns: 1 }) : t('toastPathSetMulti', { turns: maxTurn }));
  refreshView();
}

// ============ POINTER, PINCH-ZOOM, WHEEL & KEYBOARD INPUT ============
const activePointers = new Map();
let lastPinchDist = 0;
const pointerState = {
  down: false,
  moved: false,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  longPressTimer: null,
};

els.gameCanvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (appScreen !== 'game') return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    clearTimeout(pointerState.longPressTimer);
    pointerState.moved = true;
    const pts = Array.from(activePointers.values());
    lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    return;
  }
  pointerState.down = true;
  pointerState.moved = false;
  pointerState.startX = pointerState.lastX = e.clientX;
  pointerState.startY = pointerState.lastY = e.clientY;
  els.gameCanvas.setPointerCapture?.(e.pointerId);

  clearTimeout(pointerState.longPressTimer);
  pointerState.longPressTimer = setTimeout(() => {
    if (pointerState.down && !pointerState.moved && activePointers.size === 1 && state) {
      const { tx, ty } = camera.screenToTile(e.clientX, e.clientY);
      showTileTooltip(els.tooltipPopover, state, tx, ty, e.clientX, e.clientY);
    }
  }, 480);
});

els.gameCanvas.addEventListener('pointermove', (e) => {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  if (activePointers.size === 2 && appScreen === 'game') {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    if (lastPinchDist > 10 && dist > 10) {
      camera.setZoom(camera.zoom * (dist / lastPinchDist));
    }
    lastPinchDist = dist;
    return;
  }
  if (!pointerState.down || appScreen !== 'game') return;
  const dx = e.clientX - pointerState.lastX;
  const dy = e.clientY - pointerState.lastY;
  pointerState.lastX = e.clientX;
  pointerState.lastY = e.clientY;
  if (Math.hypot(e.clientX - pointerState.startX, e.clientY - pointerState.startY) > 7) {
    pointerState.moved = true;
    clearTimeout(pointerState.longPressTimer);
    hideTooltip(els.tooltipPopover);
    camera.panByScreen(dx, dy);
  }
});

els.gameCanvas.addEventListener('pointerup', (e) => {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = 0;
  clearTimeout(pointerState.longPressTimer);
  if (!pointerState.down) return;
  pointerState.down = false;
  if (!pointerState.moved && activePointers.size === 0 && appScreen === 'game' && e.button !== 2) {
    const { tx, ty } = camera.screenToTile(e.clientX, e.clientY);
    handleTileTap(tx, ty);
  }
});

els.gameCanvas.addEventListener('pointercancel', (e) => {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = 0;
  clearTimeout(pointerState.longPressTimer);
  pointerState.down = false;
});

els.gameCanvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (appScreen === 'game' && state) {
    const { tx, ty } = camera.screenToTile(e.clientX, e.clientY);
    showTileTooltip(els.tooltipPopover, state, tx, ty, e.clientX, e.clientY);
  }
});

els.gameCanvas.addEventListener('wheel', (e) => {
  if (appScreen !== 'game') return;
  e.preventDefault();
  const delta = e.deltaY > 0 ? -0.12 : 0.12;
  camera.setZoom(camera.zoom + delta);
}, { passive: false });

// Minimap tap/drag to pan camera
let miniDragging = false;
function panFromMinimap(e) {
  if (!state) return;
  const rect = els.minimapCanvas.getBoundingClientRect();
  const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  camera.centerOnTile(rx * state.map.width - 0.5, ry * state.map.height - 0.5, false);
}
els.minimapCanvas.addEventListener('pointerdown', (e) => { miniDragging = true; panFromMinimap(e); });
els.minimapCanvas.addEventListener('pointermove', (e) => { if (miniDragging) panFromMinimap(e); });
window.addEventListener('pointerup', () => { miniDragging = false; });

els.minimapCloseBtn.addEventListener('click', () => {
  minimapOpen = false;
  els.minimapContainer.classList.add('hidden');
});

els.topMuteBtn.addEventListener('click', () => {
  sound.toggleMute();
  syncStaticChrome();
});

els.langToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-lang]');
  if (!btn) return;
  sound.click();
  setLang(btn.dataset.lang);
});

onLangChange(() => refreshView());

window.addEventListener('keydown', (e) => {
  if (appScreen !== 'game' || !state) return;
  if (isTownOpen()) {
    if (e.key === 'ArrowLeft' || e.key === '[') {
      e.preventDefault();
      cycleActiveTown(-1);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === ']') {
      e.preventDefault();
      cycleActiveTown(1);
      return;
    }
  }
  if (e.key === 'Escape') {
    if (isCombatOpen()) return;
    if (isTownOpen()) {
      closeTownScreen();
      refreshView();
    } else if (!els.modalOverlay.classList.contains('hidden')) {
      closeModal(els.modalOverlay);
    }
    return;
  }
  if (!els.modalOverlay.classList.contains('hidden')) return;
  const panStep = 64;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') camera.panByScreen(panStep, 0);
  else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') camera.panByScreen(-panStep, 0);
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') camera.panByScreen(0, panStep);
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') camera.panByScreen(0, -panStep);
  else if (e.key === ' ') { e.preventDefault(); performMoveSelectedHero(); }
  else if (e.key === 'h' || e.key === 'H') hudCallbacks.onCycleHero();
  else if (e.key === 'c' || e.key === 'C') hudCallbacks.onOpenCastle();
  else if (e.key === 'e' || e.key === 'E') hudCallbacks.onEndTurn();
  else if (e.key === 'm' || e.key === 'M') hudCallbacks.onToggleMinimap();
});

window.addEventListener('resize', () => camera.resize());

// ============ ANIMATION LOOP ============
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) * 0.001);
  lastTime = now;

  if (appScreen === 'game' && state) {
    if (uiState.animHero) {
      const a = uiState.animHero;
      a.progress += dt * 7.2;
      if (a.progress >= 1) {
        a.progress = 0;
        a.idx += 1;
        if (a.idx >= a.steps.length) {
          const cb = a.onComplete;
          uiState.animHero = null;
          if (cb) cb();
        } else {
          sound.step();
        }
      }
      if (uiState.animHero) {
        const cur = uiState.animHero.steps[uiState.animHero.idx];
        uiState.animHero.wx = cur.fromX + (cur.toX - cur.fromX) * uiState.animHero.progress;
        uiState.animHero.wy = cur.fromY + (cur.toY - cur.fromY) * uiState.animHero.progress;
        camera.centerOnTile(uiState.animHero.wx, uiState.animHero.wy, true);
      }
    }

    camera.update(dt);
    renderAdventureMap(camera.ctx, state, camera, uiState, now);
    if (minimapOpen) {
      renderMinimap(minimapCtx, state, camera);
    }
    if (isTownOpen()) {
      renderActiveTownFrame(now);
    }
    if (isCombatOpen()) {
      renderActiveCombatFrame(now);
    }
    if (activeCeremony) {
      const cerCv = els.modalOverlay.querySelector('#ceremonyCanvas');
      if (cerCv) renderCeremonyCanvas(cerCv.getContext('2d'), activeCeremony, now);
    }
  }

  requestAnimationFrame(loop);
}

refreshView();
requestAnimationFrame(loop);
