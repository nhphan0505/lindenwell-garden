// Main 60fps Lindenwell Garden controller coordinating 4-season simulation, hero canvas renderer,
// 24-crop botanical sprites, tactile Web Audio SFX & ambience, Vellum HUD, orders, controls & saves.

import { TOOL_DEFS } from './data/seasons-and-weather.js';
import { GardenWorldState } from './simulation/garden-world.js';
import { GardenerHandController } from './entities/gardener-tools-and-hand.js';
import {
  GardenSfxAndAmbienceEngine,
  playCoinClinkSound,
  playFairFanfareSound,
  playHarvestPopSound,
  playSowSeedSound,
  playWaterPourSound,
} from './audio/garden-sfx-and-ambience.js';
import { GardenCanvasRenderer } from './rendering/garden-canvas-renderer.js';
import { BotanicalHudView } from './ui/hud-calendar-inventory.js';
import {
  buildShowcaseScenario,
  getSeedCycleList,
  hasSavedAlmanac,
  loadGardenAlmanac,
  saveGardenAlmanac,
} from './simulation/garden-presets-and-save.js';

export class GardenGameController {
  constructor() {
    this.canvas = document.getElementById('garden-canvas');
    this.world = new GardenWorldState(20261202);
    this.hand = new GardenerHandController();
    this.audio = new GardenSfxAndAmbienceEngine();
    this.renderer = new GardenCanvasRenderer(this.canvas);

    this.hud = new BotanicalHudView({
      onStartNewGame: () => this.startNewGame(),
      onContinueGame: () => this.continueSavedGame(),
      onEndDay: () => this.handleEndDay(),
      onToggleAudio: () => this.handleToggleAudio(),
      onSelectTool: (toolId) => this.handleSelectTool(toolId),
      onSelectSeed: (cropId) => this.handleSelectSeed(cropId),
      onBuySeed: (cropId) => this.handleBuySeed(cropId),
      onSellItem: (itemId) => this.handleSellItem(itemId),
      onSellAll: () => this.handleSellAll(),
      onDeliverOrder: (orderId) => this.handleDeliverOrder(orderId),
      onBuyUpgrade: (upgradeId) => this.handleBuyUpgrade(upgradeId),
      onDismissLedger: () => this.dismissLedger(),
      onAdvanceSeason: () => this.handleAdvanceSeason(),
      onRequestSync: () => this.hud.syncAll(this.world, this.hand),
    });

    this.screen = 'title';
    this.elapsedTime = 0;
    this.lastFrameTs = 0;
    this.frozenTime = null;
    this.isPointerDown = false;

    this.handleResize();
    this.bindInputs();
    this.initInitialScene();
    this.startLoop();

    window.__lindenwell = {
      world: this.world,
      hand: this.hand,
      renderer: this.renderer,
      hud: this.hud,
      useOnBed: (bedId) => this.applyCurrentActionToBed(bedId),
      endDay: () => this.handleEndDay(),
      dismissLedger: () => this.dismissLedger(),
      startNewGame: () => this.startNewGame(),
      sellAll: () => this.handleSellAll(),
      deliverOrder: (orderId) => this.handleDeliverOrder(orderId),
    };
  }

  initInitialScene() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');

    if (shot && ['cover', 'early', 'day2', 'late', 'day8', 'season_ledger', 'title'].includes(shot)) {
      this.renderer.computeLayout(false);
      const result = buildShowcaseScenario(this.world, this.hand, this.renderer, shot);
      this.screen = result.screen;
      this.frozenTime = 2.4;
      if (result.seasonSummary) {
        this.hud.showSeasonSummary(result.seasonSummary);
      }
      this.hud.setScreenMode(this.screen, true);
      this.hud.syncAll(this.world, this.hand);
      this.renderer.render(this.world, this.hand, this.frozenTime);
      return;
    }

    this.renderer.computeLayout(false);
    buildShowcaseScenario(this.world, this.hand, this.renderer, 'title');
    this.screen = 'title';
    this.hud.setScreenMode('title', hasSavedAlmanac());
    this.hud.syncAll(this.world, this.hand);
  }

  startNewGame() {
    this.audio.unlock();
    this.audio.playUiClick();
    this.world.reset();
    this.world.sowSeed(4, 'dew_radish');
    this.world.sowSeed(5, 'meadowbell_berry');
    this.world.waterBed(4);
    this.world.waterCanLevel = 9;
    this.hand.selectTool('watering_can');
    this.hand.activeSeedId = 'meadowbell_berry';
    this.hand.focusedBedId = 5;
    this.hand.hoveredBedId = 5;
    this.frozenTime = null;
    this.screen = 'playing';
    this.hud.setScreenMode('playing', true);
    this.hud.syncAll(this.world, this.hand);
    this.hud.showToast('Welcome to Lindenwell! Water your sprouts, weigh fast vs. fair crops, and end the day.');
    saveGardenAlmanac(this.world, this.hand);
  }

  continueSavedGame() {
    this.audio.unlock();
    this.audio.playUiClick();
    if (!loadGardenAlmanac(this.world, this.hand)) {
      this.startNewGame();
      return;
    }
    this.frozenTime = null;
    this.screen = 'playing';
    this.hud.setScreenMode('playing', true);
    this.hud.syncAll(this.world, this.hand);
    this.hud.showToast(`Welcome back — ${this.world.getSeasonDef().name} Day ${this.world.day}!`);
  }

  handleResize() {
    const rect = this.canvas.getBoundingClientRect();
    this.renderer.resize(rect.width || window.innerWidth, rect.height || window.innerHeight, window.devicePixelRatio || 1);
  }

  bindInputs() {
    window.addEventListener('resize', () => this.handleResize());

    this.canvas.addEventListener('pointermove', (ev) => {
      const pt = this.getCanvasPoint(ev);
      this.hand.setPointer(pt.x, pt.y, true);
      const hit = this.renderer.hitTest(pt.x, pt.y, this.world);
      if (hit && hit.kind === 'bed') {
        this.hand.hoveredBedId = hit.bedId;
        this.hand.focusedBedId = hit.bedId;
        this.hand.hoveredLandmark = null;
      } else if (hit && hit.kind === 'landmark') {
        this.hand.hoveredBedId = null;
        this.hand.hoveredLandmark = hit.id;
      } else {
        this.hand.hoveredBedId = null;
        this.hand.hoveredLandmark = null;
      }
      this.hud.syncBedInspector(this.world, this.hand);
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hand.pointerInsideCanvas = false;
      this.isPointerDown = false;
    });

    this.canvas.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      if (this.screen !== 'playing' || this.hud.isModalOpen()) return;
      this.audio.unlock();
      this.isPointerDown = true;
      const pt = this.getCanvasPoint(ev);
      this.hand.setPointer(pt.x, pt.y, true);
      this.handleCanvasClick(pt.x, pt.y);
    });

    window.addEventListener('pointerup', () => {
      this.isPointerDown = false;
    });

    window.addEventListener('keydown', (ev) => this.handleKeyDown(ev));
  }

  getCanvasPoint(ev) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  handleCanvasClick(x, y) {
    const hit = this.renderer.hitTest(x, y, this.world);
    if (!hit) return;

    if (hit.kind === 'landmark') {
      if (hit.id === 'well') {
        const res = this.world.refillWaterCan();
        this.hand.triggerWellRipple();
        this.hand.selectTool('watering_can');
        this.audio.playWellRefill();
        this.hand.spawnPopup(hit.x, hit.y - 36, `Refilled ${res.level}/${res.max}!`, '#d9f7ff', 'rgba(22, 86, 116, 0.94)');
        this.hud.syncAll(this.world, this.hand);
      } else if (hit.id === 'order_board') {
        const activeOrder = this.world.getActiveOrder();
        if (activeOrder && !activeOrder.completed) {
          const res = this.world.deliverVillagerOrder(activeOrder.id);
          if (res.ok) {
            playFairFanfareSound(this.audio);
            this.hand.spawnPopup(hit.x, hit.y - 26, `+${res.earned}g Order Filled!`, '#fff4bd', 'rgba(32, 92, 46, 0.94)');
            saveGardenAlmanac(this.world, this.hand);
            this.hud.syncAll(this.world, this.hand);
          } else {
            this.audio.playUiClick();
            this.hud.openWorkshop('orders');
          }
        } else {
          this.audio.playUiClick();
          this.hud.openWorkshop('orders');
        }
      } else if (hit.id === 'market') {
        this.audio.playUiClick();
        this.hud.openWorkshop('almanac');
      } else if (hit.id === 'compost') {
        this.audio.playUiClick();
        this.hand.selectTool('compost');
        this.hud.showToast('Compost Scoop [5] equipped — click any bed to boost N-P-K (+34) & 3d mulch (5g).');
        this.hud.syncAll(this.world, this.hand);
      }
      return;
    }

    if (hit.kind === 'bed') {
      this.applyCurrentActionToBed(hit.bedId);
    }
  }

  applyCurrentActionToBed(bedId) {
    const bed = this.world.getBed(bedId);
    if (!bed || !bed.unlocked) return;
    const center = this.renderer.getBedCenter(bedId);

    if (this.world.pendingPlacementStructure) {
      const res = this.world.placeStructureOnBed(bedId);
      if (res.ok) {
        playHarvestPopSound(this.audio, true);
        this.hand.triggerToolPulse(center.x, center.y, 'compost', '#f3c358');
        this.hand.spawnPopup(center.x, center.y - 26, `Installed ${res.structureId.replace('_', ' ')}!`, '#fff5cc', 'rgba(32, 92, 48, 0.94)');
        saveGardenAlmanac(this.world, this.hand);
        this.hud.syncAll(this.world, this.hand);
      } else {
        this.audio.playSoftError();
        this.hud.showToast(res.reason);
      }
      return;
    }

    const tool = this.hand.activeTool;

    if (tool === 'watering_can') {
      const res = this.world.waterBed(bedId);
      if (res.ok) {
        playWaterPourSound(this.audio);
        this.hand.triggerWaterPour(center.x, center.y);
        if (res.soilState === 'waterlogged') {
          this.hand.spawnPopup(center.x, center.y - 28, 'Waterlogged! Let drain', '#ffd89e', 'rgba(148, 62, 34, 0.94)');
        } else {
          this.hand.spawnPopup(center.x, center.y - 28, `+${res.delta}% Water`, '#d8f6ff', 'rgba(24, 92, 124, 0.92)');
        }
      } else {
        this.audio.playSoftError();
        this.hud.showToast(res.reason);
      }
    } else if (tool === 'seeds') {
      const res = this.world.sowSeed(bedId, this.hand.activeSeedId);
      if (res.ok) {
        playSowSeedSound(this.audio);
        this.hand.triggerToolPulse(center.x, center.y, 'seeds', '#e8d094');
        const rotSuffix = res.rotationStatus === 'rotated' ? ' · +16% Rotation!' : '';
        const label = res.autoBought
          ? `Sowed ${res.crop.shortName} (-${res.crop.seedCost}g)`
          : `Sowed ${res.crop.shortName}${rotSuffix}`;
        this.hand.spawnPopup(center.x, center.y - 28, label, '#f4ffe0', 'rgba(34, 88, 44, 0.94)');
      } else {
        this.audio.playSoftError();
        this.hud.showToast(res.reason);
      }
    } else if (tool === 'basket') {
      const res = this.world.harvestBed(bedId);
      if (res.ok) {
        playHarvestPopSound(this.audio, res.starred);
        this.hand.triggerToolPulse(center.x, center.y, 'harvest', res.crop.accentColor);
        this.hand.spawnHarvestArc(center.x, center.y - 12, this.renderer.width - 96, 220, res.crop.id, res.crop.accentColor);
        const starText = res.starred ? '★ ' : '';
        const nTag = res.nitrogenFixed ? ' (+N!)' : '';
        this.hand.spawnPopup(
          center.x,
          center.y - 30,
          `+${res.quantity} ${starText}${res.crop.shortName}!${nTag}`,
          res.starred ? '#ffe98a' : '#fff8e8',
          'rgba(32, 92, 46, 0.94)',
        );
      } else {
        this.audio.playSoftError();
        this.hud.showToast(res.reason);
      }
    } else if (tool === 'trowel') {
      const res = this.world.trowelBed(bedId);
      if (res.ok) {
        this.audio.playTrowelDig();
        this.hand.triggerToolPulse(center.x, center.y, 'soil', '#855834');
        const msg =
          res.action === 'weeded'
            ? 'Weeds Cleared!'
            : res.action === 'aerated'
              ? 'Soil Aerated!'
              : res.action === 'cleared_withered'
                ? 'Bed Cleared'
                : 'Soil Tilled';
        this.hand.spawnPopup(center.x, center.y - 26, msg);
      } else {
        this.audio.playSoftError();
        this.hud.showToast('Soil is already tilled and ready for seeds.');
      }
    } else if (tool === 'compost') {
      const res = this.world.compostBed(bedId);
      if (res.ok) {
        this.audio.playCompost();
        this.hand.triggerToolPulse(center.x, center.y, 'compost', '#e0a944');
        this.hand.spawnPopup(center.x, center.y - 28, `+${res.fertilityGain}% N-P-K Richness`, '#ffe89c', 'rgba(84, 52, 22, 0.94)');
      } else {
        this.audio.playSoftError();
        this.hud.showToast(res.reason);
      }
    } else if (tool === 'shears') {
      const res = this.world.shearsBed(bedId);
      if (res.ok) {
        this.audio.playShearsSnip();
        this.hand.triggerToolPulse(center.x, center.y, 'leaf', '#68ab54');
        const msg =
          res.action === 'cleared_pests'
            ? 'Pests Cleared!'
            : res.action === 'pruned_vigor'
              ? 'Pruned (+Growth!)'
              : 'Trimmed Clean';
        this.hand.spawnPopup(center.x, center.y - 26, msg);
      } else {
        this.audio.playSoftError();
        this.hud.showToast(res.reason || 'Nothing to prune here.');
      }
    }

    saveGardenAlmanac(this.world, this.hand);
    this.hud.syncAll(this.world, this.hand);
  }

  handleSelectTool(toolId) {
    this.audio.unlock();
    this.audio.playUiClick();
    this.world.pendingPlacementStructure = null;
    this.hand.selectTool(toolId);
    this.hud.syncAll(this.world, this.hand);
  }

  handleSelectSeed(cropId) {
    this.audio.unlock();
    this.audio.playUiClick();
    this.world.pendingPlacementStructure = null;
    this.hand.selectSeed(cropId);
    this.hud.syncAll(this.world, this.hand);
  }

  handleBuySeed(cropId) {
    this.audio.unlock();
    const res = this.world.buySeed(cropId, 1);
    if (res.ok) {
      playCoinClinkSound(this.audio);
      this.hand.selectSeed(cropId);
      this.hud.showToast(`Bought ${res.crop.shortName} seed (-${res.spent}g)`);
      saveGardenAlmanac(this.world, this.hand);
    } else {
      this.audio.playSoftError();
      this.hud.showToast(res.reason);
    }
    this.hud.syncAll(this.world, this.hand);
  }

  handleSellItem(itemId) {
    this.audio.unlock();
    const res = this.world.sellHarvestItem(itemId, false);
    if (res.ok) {
      playCoinClinkSound(this.audio);
      const def = this.world.getItemDisplayDef(itemId);
      this.hud.showToast(`Sold ${def ? def.shortName : itemId} for +${res.earned}g!`);
      saveGardenAlmanac(this.world, this.hand);
      this.hud.syncAll(this.world, this.hand);
    }
  }

  handleSellAll() {
    this.audio.unlock();
    const res = this.world.sellAllHarvest();
    if (res.ok) {
      playCoinClinkSound(this.audio);
      this.hud.showToast(`Market sale complete! Sold ${res.soldQty} items for +${res.earned}g!`);
      saveGardenAlmanac(this.world, this.hand);
      this.hud.syncAll(this.world, this.hand);
    }
  }

  handleDeliverOrder(orderId) {
    this.audio.unlock();
    const res = this.world.deliverVillagerOrder(orderId);
    if (res.ok) {
      playFairFanfareSound(this.audio);
      this.hud.showToast(`Delivered "${res.order.title}"! +${res.earned}g & +${res.ribbons} Fair Ribbon ★`);
      saveGardenAlmanac(this.world, this.hand);
      this.hud.syncAll(this.world, this.hand);
    } else {
      this.audio.playSoftError();
      this.hud.showToast(res.reason);
    }
  }

  handleBuyUpgrade(upgradeId) {
    this.audio.unlock();
    const res = this.world.buyUpgrade(upgradeId);
    if (res.ok) {
      playFairFanfareSound(this.audio);
      if (res.immediate) {
        this.hud.showToast(`Built ${res.upgrade.name}!`);
      } else {
        this.hud.closeWorkshop();
        this.hud.showToast(`Click any raised cedar bed to place your ${res.upgrade.name}!`);
      }
      saveGardenAlmanac(this.world, this.hand);
      this.hud.syncAll(this.world, this.hand);
    } else {
      this.audio.playSoftError();
      this.hud.showToast(res.reason);
    }
  }

  handleEndDay() {
    if (this.screen !== 'playing') return;
    this.audio.unlock();
    this.audio.playEndDayBell();
    this.hud.closeWorkshop();

    const report = this.world.advanceDay();
    saveGardenAlmanac(this.world, this.hand);

    if (report.seasonEnded && report.seasonSummary) {
      playFairFanfareSound(this.audio);
      this.screen = 'season_summary';
      this.hud.showSeasonSummary(report.seasonSummary);
      this.hud.setScreenMode('season_summary', true);
    } else {
      this.screen = 'ledger';
      this.hud.showLedgerModal(report);
      this.hud.setScreenMode('ledger', true);
    }
    this.hud.syncAll(this.world, this.hand);
  }

  dismissLedger() {
    this.audio.playUiClick();
    this.screen = 'playing';
    this.hud.setScreenMode('playing', true);
    this.hud.syncAll(this.world, this.hand);
  }

  handleAdvanceSeason() {
    this.audio.playEndDayBell();
    this.world.startNextSeason();
    const seasonalSeeds = getSeedCycleList(this.world.seasonId);
    if (seasonalSeeds[0]) this.hand.activeSeedId = seasonalSeeds[0];
    this.screen = 'playing';
    this.hud.setScreenMode('playing', true);
    this.hud.syncAll(this.world, this.hand);
    this.hud.showToast(`${this.world.getSeasonDef().name} has arrived! Fresh seasonal seeds & orders await.`);
    saveGardenAlmanac(this.world, this.hand);
  }

  handleToggleAudio() {
    const muted = this.audio.toggleMute();
    this.hud.setAudioMuted(muted);
  }

  handleKeyDown(ev) {
    if (ev.repeat) return;
    const key = ev.key.toLowerCase();

    if (key === 'escape') {
      this.world.pendingPlacementStructure = null;
      this.hud.closeWorkshop();
      if (this.screen === 'ledger') this.dismissLedger();
      return;
    }

    if (this.screen === 'title' && (key === 'enter' || key === ' ')) {
      ev.preventDefault();
      this.startNewGame();
      return;
    }

    if (this.screen === 'ledger' && (key === 'enter' || key === ' ')) {
      ev.preventDefault();
      this.dismissLedger();
      return;
    }

    if (this.screen !== 'playing' || this.hud.isModalOpen()) return;

    const idx = Number(key) - 1;
    if (idx >= 0 && idx < TOOL_DEFS.length) {
      this.handleSelectTool(TOOL_DEFS[idx].id);
      return;
    }

    if (key === 'w' || key === 'arrowup') {
      this.hand.pointerInsideCanvas = false;
      this.hand.moveFocusByKey(-1, 0, this.world.beds);
      this.hud.syncBedInspector(this.world, this.hand);
    } else if (key === 's' || key === 'arrowdown') {
      this.hand.pointerInsideCanvas = false;
      this.hand.moveFocusByKey(1, 0, this.world.beds);
      this.hud.syncBedInspector(this.world, this.hand);
    } else if (key === 'a' || key === 'arrowleft') {
      this.hand.pointerInsideCanvas = false;
      this.hand.moveFocusByKey(0, -1, this.world.beds);
      this.hud.syncBedInspector(this.world, this.hand);
    } else if (key === 'd' || key === 'arrowright') {
      this.hand.pointerInsideCanvas = false;
      this.hand.moveFocusByKey(0, 1, this.world.beds);
      this.hud.syncBedInspector(this.world, this.hand);
    } else if (key === ' ' || key === 'enter') {
      ev.preventDefault();
      this.applyCurrentActionToBed(this.hand.focusedBedId);
    } else if (key === 'e') {
      this.handleEndDay();
    } else if (key === 'r') {
      const res = this.world.refillWaterCan();
      this.hand.triggerWellRipple();
      this.audio.playWellRefill();
      this.hud.showToast(`Copper Watering Can refilled (${res.level}/${res.max})!`);
      this.hud.syncAll(this.world, this.hand);
    } else if (key === 'm') {
      this.handleToggleAudio();
    } else if (key === 'b') {
      this.hud.openWorkshop('build');
    } else if (key === 'q') {
      const list = getSeedCycleList(this.world.seasonId);
      const cur = list.indexOf(this.hand.activeSeedId);
      const next = list[(cur + 1) % list.length];
      if (next) this.handleSelectSeed(next);
    }
  }

  startLoop() {
    const tick = (ts) => {
      if (!this.lastFrameTs) this.lastFrameTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;

      if (this.frozenTime === null) {
        this.elapsedTime += dt;
        for (const bed of this.world.beds) {
          if (bed.visualShake > 0) bed.visualShake = Math.max(0, bed.visualShake - dt * 1.8);
          if (bed.soil.lastWateredPulse > 0) bed.soil.lastWateredPulse = Math.max(0, bed.soil.lastWateredPulse - dt);
        }
        const focusCenter = this.renderer.getBedCenter(this.hand.hoveredBedId ?? this.hand.focusedBedId);
        this.hand.update(dt, focusCenter);
      }

      this.renderer.render(this.world, this.hand, this.frozenTime ?? this.elapsedTime);
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GardenGameController();
});
