// Ultra-tidy full-bleed Botanical HUD controller:
// Top 4-Season Calendar & Fair Ribbon, Unified Bottom Oak Potting-Bench (Seed Satchel | Tools | Harvest Basket),
// Bold Bed N-P-K & Empty-Bed Plant-Choice Advisor, Morning Ledger, Workshop/Orders/24-Crop Almanac & Season Ledger.

import { CROP_BY_ID, HEIRLOOM_CROPS } from '../data/heirloom-crops.js';
import {
  DAYS_PER_SEASON,
  GARDEN_UPGRADES,
  GROWTH_STAGE_LABELS,
  SEASONS,
  TOOL_DEFS,
} from '../data/seasons-and-weather.js';
import { getCropIconDataUrl } from '../rendering/botanical-crop-sprites.js';
import { loadBestAlmanacRecord } from '../simulation/garden-presets-and-save.js';
import {
  buildEmptyBedPlantingChoice,
  evaluateOrderProgress,
} from '../simulation/villager-orders-and-fair.js';

const TOOL_SVG_ICONS = {
  trowel: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 9.5 21 3"/><path d="M12 12 3 21l2-9 5-5 9-2-7 7Z" fill="currentColor" fill-opacity="0.2"/></svg>`,
  seeds: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-4.5-2.5-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-2.5 8.5-7 11Z" fill="currentColor" fill-opacity="0.2"/><path d="M12 7v9"/></svg>`,
  watering_can: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10h9v8a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-8Z" fill="currentColor" fill-opacity="0.25"/><path d="M17 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 15 3 11"/><path d="M2 10l2 2"/><path d="M10 10V8a3 3 0 0 1 6 0v2"/></svg>`,
  basket: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11h14l-1.5 8h-11L5 11Z" fill="currentColor" fill-opacity="0.22"/><path d="M8 11a4 4 0 0 1 8 0"/></svg>`,
  compost: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18c2-4 5-6 8-6s6 2 8 6H4Z" fill="currentColor" fill-opacity="0.25"/><circle cx="9" cy="9" r="1.4"/><circle cx="15" cy="8" r="1.4"/><circle cx="12" cy="5.5" r="1.4"/></svg>`,
  shears: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.2 15.8 18 5"/><path d="M15.8 15.8 6 5"/></svg>`,
};

export class BotanicalHudView {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.workshopTab = 'build';

    this.el = {
      app: document.getElementById('garden-app'),
      seasonBadge: document.getElementById('season-badge'),
      dayCounter: document.getElementById('day-counter'),
      calendarPips: document.getElementById('calendar-pips'),
      weatherToday: document.getElementById('weather-today'),
      weatherTomorrow: document.getElementById('weather-tomorrow'),
      goalTitle: document.getElementById('goal-title'),
      goalNumbers: document.getElementById('goal-numbers'),
      goalBarFill: document.getElementById('goal-bar-fill'),
      goldValue: document.getElementById('gold-value'),
      btnAudio: document.getElementById('btn-audio-toggle'),
      btnAlmanac: document.getElementById('btn-almanac'),
      btnEndDay: document.getElementById('btn-end-day'),
      seedSeasonTag: document.getElementById('seed-season-tag'),
      btnAllSeeds: document.getElementById('btn-all-seeds'),
      seedList: document.getElementById('seed-list'),
      basketCountTag: document.getElementById('basket-count-tag'),
      btnDeliverOrder: document.getElementById('btn-deliver-order'),
      harvestList: document.getElementById('harvest-list'),
      btnSellAll: document.getElementById('btn-sell-all'),
      sellAllValue: document.getElementById('sell-all-value'),
      toolSlots: document.getElementById('tool-slots'),
      btnWorkshop: document.getElementById('btn-workshop'),
      bedInspector: document.getElementById('bed-inspector'),
      inspTitle: document.getElementById('insp-title'),
      inspStage: document.getElementById('insp-stage'),
      inspMoisture: document.getElementById('insp-moisture'),
      inspFertility: document.getElementById('insp-fertility'),
      inspExtra: document.getElementById('insp-extra'),
      toastStack: document.getElementById('toast-stack'),
      titleOverlay: document.getElementById('title-overlay'),
      titleBestRecord: document.getElementById('title-best-record'),
      btnPlayNew: document.getElementById('btn-play-new'),
      btnPlayContinue: document.getElementById('btn-play-continue'),
      ledgerOverlay: document.getElementById('ledger-overlay'),
      ledgerHeading: document.getElementById('ledger-heading'),
      ledgerWeatherBadge: document.getElementById('ledger-weather-badge'),
      ledgerStatsRow: document.getElementById('ledger-stats-row'),
      ledgerEvents: document.getElementById('ledger-events'),
      ledgerMarketNote: document.getElementById('ledger-market-note'),
      btnLedgerContinue: document.getElementById('btn-ledger-continue'),
      workshopOverlay: document.getElementById('workshop-overlay'),
      tabWsBuild: document.getElementById('tab-ws-build'),
      tabWsOrders: document.getElementById('tab-ws-orders'),
      tabWsAlmanac: document.getElementById('tab-ws-almanac'),
      btnWorkshopClose: document.getElementById('btn-workshop-close'),
      workshopBody: document.getElementById('workshop-body'),
      seasonOverlay: document.getElementById('season-overlay'),
      seasonSummaryTitle: document.getElementById('season-summary-title'),
      seasonSummaryMedal: document.getElementById('season-summary-medal'),
      seasonSummaryDesc: document.getElementById('season-summary-desc'),
      seasonSummaryStats: document.getElementById('season-summary-stats'),
      btnSeasonNext: document.getElementById('btn-season-next'),
      btnSeasonRestart: document.getElementById('btn-season-restart'),
    };

    this.activeOrderId = null;
    this.bindEvents();
  }

  bindEvents() {
    this.el.btnPlayNew.addEventListener('click', () => this.callbacks.onStartNewGame());
    this.el.btnPlayContinue.addEventListener('click', () => this.callbacks.onContinueGame());
    this.el.btnEndDay.addEventListener('click', () => this.callbacks.onEndDay());
    this.el.btnAudio.addEventListener('click', () => this.callbacks.onToggleAudio());
    this.el.btnAlmanac.addEventListener('click', () => this.openWorkshop('almanac'));
    this.el.btnAllSeeds.addEventListener('click', () => this.openWorkshop('almanac'));
    this.el.btnWorkshop.addEventListener('click', () => this.openWorkshop('build'));
    this.el.btnWorkshopClose.addEventListener('click', () => this.closeWorkshop());
    this.el.btnSellAll.addEventListener('click', () => this.callbacks.onSellAll());
    this.el.btnDeliverOrder.addEventListener('click', () => {
      if (this.activeOrderId) this.callbacks.onDeliverOrder(this.activeOrderId);
    });
    this.el.btnLedgerContinue.addEventListener('click', () => this.callbacks.onDismissLedger());
    this.el.btnSeasonNext.addEventListener('click', () => this.callbacks.onAdvanceSeason());
    this.el.btnSeasonRestart.addEventListener('click', () => this.callbacks.onStartNewGame());

    const setWsTab = (tab) => {
      this.workshopTab = tab;
      this.el.tabWsBuild.classList.toggle('active', tab === 'build');
      this.el.tabWsOrders.classList.toggle('active', tab === 'orders');
      this.el.tabWsAlmanac.classList.toggle('active', tab === 'almanac');
      this.callbacks.onRequestSync();
    };
    this.el.tabWsBuild.addEventListener('click', () => setWsTab('build'));
    this.el.tabWsOrders.addEventListener('click', () => setWsTab('orders'));
    this.el.tabWsAlmanac.addEventListener('click', () => setWsTab('almanac'));
  }

  setScreenMode(mode, hasSave = false) {
    this.el.app.dataset.screen = mode;
    this.el.titleOverlay.classList.toggle('hidden', mode !== 'title');
    this.el.ledgerOverlay.classList.toggle('hidden', mode !== 'ledger');
    this.el.seasonOverlay.classList.toggle('hidden', mode !== 'season_summary');

    if (mode === 'title') {
      this.el.btnPlayContinue.classList.toggle('hidden', !hasSave);
      const best = loadBestAlmanacRecord();
      this.el.titleBestRecord.textContent = best
        ? `${best.totalEarnedGold}g · ${best.totalHarvests} Picks`
        : 'Ready to Sow';
    }
  }

  openWorkshop(tab = 'build') {
    this.workshopTab = tab;
    this.el.tabWsBuild.classList.toggle('active', tab === 'build');
    this.el.tabWsOrders.classList.toggle('active', tab === 'orders');
    this.el.tabWsAlmanac.classList.toggle('active', tab === 'almanac');
    this.el.workshopOverlay.classList.remove('hidden');
    this.callbacks.onRequestSync();
  }

  closeWorkshop() {
    this.el.workshopOverlay.classList.add('hidden');
  }

  isModalOpen() {
    return (
      !this.el.titleOverlay.classList.contains('hidden') ||
      !this.el.ledgerOverlay.classList.contains('hidden') ||
      !this.el.workshopOverlay.classList.contains('hidden') ||
      !this.el.seasonOverlay.classList.contains('hidden')
    );
  }

  setAudioMuted(muted) {
    this.el.btnAudio.classList.toggle('muted', muted);
  }

  showToast(message) {
    const node = document.createElement('div');
    node.className = 'garden-toast';
    node.textContent = message;
    this.el.toastStack.appendChild(node);
    while (this.el.toastStack.children.length > 3) {
      this.el.toastStack.removeChild(this.el.toastStack.firstChild);
    }
    window.setTimeout(() => {
      node.remove();
    }, 2400);
  }

  showLedgerModal(report) {
    const nextSeason = SEASONS[report.newSeasonId] || SEASONS.spring;
    this.el.ledgerHeading.textContent = `Dawn of ${nextSeason.name} Day ${report.newDay}`;
    this.el.ledgerWeatherBadge.textContent = `${report.dawnWeather.symbol} ${report.dawnWeather.name}`;

    this.el.ledgerStatsRow.innerHTML = `
      <div class="ledger-stat-box"><span>Ripe Beds</span><strong class="tabular">${report.maturedCrops}</strong></div>
      <div class="ledger-stat-box"><span>Grew Overnight</span><strong class="tabular">${report.progressedCrops}</strong></div>
      <div class="ledger-stat-box"><span>Auto-Watered</span><strong class="tabular">${report.rainBeds + report.sprinklerBeds + (report.dripBeds || 0)}</strong></div>
      <div class="ledger-stat-box"><span>Honey Jars</span><strong class="tabular">${report.honeyHarvested}</strong></div>
    `;

    this.el.ledgerEvents.innerHTML = report.events
      .map((line) => `<li><span>✦</span><span>${line}</span></li>`)
      .join('');

    this.el.ledgerMarketNote.innerHTML = `
      <strong>Market Surge (+35%):</strong>
      ${report.spotlightCrop.name} is fetching <strong>${report.spotlightPrice.price}g</strong> each today!
    `;
  }

  showSeasonSummary(summary) {
    this.el.seasonSummaryTitle.textContent = `${summary.fairName} Complete`;
    this.el.seasonSummaryMedal.textContent = summary.medal;
    const nextLabel = summary.nextSeasonName ? `Play ${summary.nextSeasonName}` : 'Play Next Season';
    this.el.btnSeasonNext.textContent = nextLabel;
    this.el.seasonSummaryDesc.textContent =
      summary.earnedGold >= summary.goalGold
        ? `Your terrace swept the ${summary.fairName}! Carry your irrigation, Glasshouse, living N-P-K soil, and heirloom purse into ${summary.nextSeasonName || 'the next season'}.`
        : `You tended Lindenwell Terrace faithfully through ${summary.seasonName}. Carry your structures, N-P-K loam, and gold into ${summary.nextSeasonName || 'the next season'}!`;

    this.el.seasonSummaryStats.innerHTML = `
      <div class="ledger-stat-box"><span>Season Gold</span><strong class="tabular">${summary.earnedGold}g</strong></div>
      <div class="ledger-stat-box"><span>Orders Done</span><strong class="tabular">${summary.ordersDone ?? 0} / ${summary.ordersTotal ?? 2}</strong></div>
      <div class="ledger-stat-box"><span>Harvests</span><strong class="tabular">${summary.harvestCount}</strong></div>
      <div class="ledger-stat-box"><span>Soil N-P-K</span><strong class="tabular">${summary.avgSoil ?? 84}%</strong></div>
    `;
  }

  syncAll(world, hand) {
    const season = world.getSeasonDef();
    this.el.app.dataset.season = world.seasonId;

    // 1. Top 4-Season Calendar & Weather Ribbon
    this.el.seasonBadge.textContent = season.badgeLabel;
    this.el.seasonBadge.className = `season-badge season-${world.seasonId}`;
    this.el.dayCounter.textContent = `Day ${world.day} / ${DAYS_PER_SEASON}`;

    const calDays = world.weatherMarket.getSeasonCalendarSummary(world.seasonId);
    this.el.calendarPips.innerHTML = calDays
      .map((entry) => {
        const cls = [
          'cal-pip',
          entry.day < world.day ? 'past' : entry.day === world.day ? 'today' : '',
          `weather-${entry.weather.id}`,
        ]
          .filter(Boolean)
          .join(' ');
        const content = entry.day === world.day ? `${entry.day}` : entry.weather.symbol;
        return `<span class="${cls}" title="Day ${entry.day}: ${entry.weather.name}">${content}</span>`;
      })
      .join('');

    const todayW = world.getTodayWeather();
    const nextW = world.getTomorrowWeather();
    this.el.weatherToday.querySelector('.weather-icon').textContent = todayW.symbol;
    this.el.weatherToday.querySelector('.weather-name').textContent = todayW.shortName;
    this.el.weatherTomorrow.querySelector('.weather-icon').textContent = nextW.symbol;
    this.el.weatherTomorrow.querySelector('.weather-name').textContent = nextW.shortName;

    this.el.goalTitle.textContent = season.fairName;
    this.el.goalNumbers.textContent = `${world.seasonEarnedGold}/${season.goalGold}g`;
    const pct = Math.min(100, Math.round((world.seasonEarnedGold / Math.max(1, season.goalGold)) * 100));
    this.el.goalBarFill.style.width = `${pct}%`;
    this.el.goldValue.textContent = `${world.gold}g`;

    // 2. Bottom-Left Horizontal Seed Satchel Tray (5 legible full-name packets + All 24 shop)
    this.el.seedSeasonTag.textContent = season.name;
    const seasonal = HEIRLOOM_CROPS.filter((crop) => crop.seasons.includes(world.seasonId)).slice(0, 5);
    this.el.seedList.innerHTML = '';
    for (const crop of seasonal) {
      const qty = world.seeds[crop.id] || 0;
      const isSelected = hand.activeSeedId === crop.id && hand.activeTool === 'seeds';
      const chip = document.createElement('div');
      chip.className = `seed-chip${isSelected ? ' active' : ''}`;
      chip.title = `${crop.name} (${crop.daysToGrow}d · ${crop.traitTag}) — Click to sow, click price to buy`;
      chip.innerHTML = `
        <img class="crop-badge-img" src="${getCropIconDataUrl(crop.id)}" alt="${crop.shortName}" />
        <div class="seed-chip-info">
          <span class="seed-chip-name">${crop.shortName}</span>
          <div class="seed-chip-meta">
            <span class="seed-qty tabular${qty === 0 ? ' empty' : ''}">x${qty}</span>
            <button class="seed-buy-btn tabular" type="button" title="Buy 1 ${crop.name} seed for ${crop.seedCost}g">${crop.seedCost}g</button>
          </div>
        </div>
      `;
      chip.addEventListener('click', (ev) => {
        if (ev.target.closest('.seed-buy-btn')) return;
        this.callbacks.onSelectSeed(crop.id);
      });
      chip.querySelector('.seed-buy-btn').addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.callbacks.onBuySeed(crop.id);
      });
      this.el.seedList.appendChild(chip);
    }

    // 3. Bottom-Center Hand Tools
    this.el.toolSlots.innerHTML = '';
    for (const tool of TOOL_DEFS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tool-slot-btn${hand.activeTool === tool.id ? ' active' : ''}`;
      btn.title = `[${tool.hotkey}] ${tool.label}: ${tool.desc}`;

      let waterMarkup = '';
      if (tool.id === 'watering_can') {
        const wPct = Math.round((world.waterCanLevel / Math.max(1, world.maxWaterCan)) * 100);
        waterMarkup = `
          <span class="water-gauge-badge tabular">${world.waterCanLevel}/${world.maxWaterCan}</span>
          <span class="water-bar-mini"><span class="water-bar-mini-fill" style="width:${wPct}%"></span></span>
        `;
      }

      btn.innerHTML = `
        <span class="tool-hotkey">${tool.hotkey}</span>
        <span class="tool-svg-wrap">${TOOL_SVG_ICONS[tool.id]}</span>
        <span class="tool-label">${tool.label}</span>
        ${waterMarkup}
      `;
      btn.addEventListener('click', () => this.callbacks.onSelectTool(tool.id));
      this.el.toolSlots.appendChild(btn);
    }

    // 4. Bottom-Right Harvest Basket Tray & Inset Sell All
    const totalHarvestItems = world.getHarvestTotalCount();
    const totalHarvestValue = world.getHarvestTotalValue();
    this.el.basketCountTag.textContent = `${totalHarvestItems}`;

    const activeOrder = world.getActiveOrder();
    if (activeOrder) {
      this.activeOrderId = activeOrder.id;
      const prog = evaluateOrderProgress(activeOrder, world.harvest);
      this.el.btnDeliverOrder.classList.toggle('hidden', !prog.ready);
      this.el.btnDeliverOrder.textContent = `Deliver +${activeOrder.rewardGold}g ★`;
    } else {
      this.el.btnDeliverOrder.classList.add('hidden');
    }

    this.el.harvestList.innerHTML = '';
    const harvestEntries = Object.entries(world.harvest).filter(
      ([, bucket]) => (bucket.normal || 0) + (bucket.starred || 0) > 0,
    );

    if (harvestEntries.length === 0) {
      this.el.harvestList.innerHTML = `
        <div class="basket-empty-state">
          Pick ripe crops with <strong>Basket [4]</strong> to fill orders or sell at market rates.
        </div>
      `;
    } else {
      for (const [itemId, bucket] of harvestEntries.slice(0, 4)) {
        const def = world.getItemDisplayDef(itemId);
        if (!def) continue;
        const pInfo = world.weatherMarket.getPriceInfo(itemId);
        const qty = (bucket.normal || 0) + (bucket.starred || 0);
        const trendCls = pInfo.delta > 0 ? 'trend-up' : pInfo.delta < 0 ? 'trend-down' : 'trend-flat';
        const arrow = pInfo.delta > 0 ? '▲' : pInfo.delta < 0 ? '▼' : '';

        const chip = document.createElement('div');
        chip.className = 'harvest-chip';
        chip.title = `Click to sell 1 ${def.name} (${pInfo.price}g base, ★ +35%)`;
        chip.innerHTML = `
          <img class="crop-badge-img" src="${getCropIconDataUrl(itemId)}" alt="${def.shortName}" />
          <div class="harvest-chip-info tabular">
            <span class="harvest-chip-top"><span>x${qty}</span>${bucket.starred > 0 ? `<span class="harvest-star-badge">★${bucket.starred}</span>` : ''}</span>
            <span class="harvest-price-line ${trendCls}">${pInfo.price}g${arrow}</span>
          </div>
        `;
        chip.addEventListener('click', () => this.callbacks.onSellItem(itemId));
        this.el.harvestList.appendChild(chip);
      }
    }

    this.el.btnSellAll.disabled = totalHarvestItems === 0;
    this.el.sellAllValue.textContent = `${totalHarvestValue}g`;

    if (!this.el.workshopOverlay.classList.contains('hidden')) {
      this.renderWorkshopBody(world);
    }

    this.syncBedInspector(world, hand);
  }

  syncBedInspector(world, hand) {
    const activeId = hand.hoveredBedId ?? (!hand.pointerInsideCanvas ? hand.focusedBedId : null);
    const bed = activeId !== null ? world.getBed(activeId) : null;
    if (!bed || !bed.unlocked) {
      this.el.bedInspector.classList.add('hidden');
      return;
    }

    this.el.bedInspector.classList.remove('hidden');
    const nVal = Math.round(bed.soil.nitrogen ?? bed.soil.fertility ?? 80);
    const pVal = Math.round(bed.soil.phosphorus ?? bed.soil.fertility ?? 80);
    const kVal = Math.round(bed.soil.potassium ?? bed.soil.fertility ?? 80);
    const avgNpk = Math.round((nVal + pVal + kVal) / 3);
    const soilTier = avgNpk >= 78 ? 'Rich NPK' : avgNpk >= 52 ? 'Balanced NPK' : 'Low NPK';
    const mText = bed.soil.waterlogged ? `${Math.round(bed.soil.moisture)}% Wet!` : `${Math.round(bed.soil.moisture)}%`;

    this.el.inspMoisture.textContent = `Water ${mText}`;
    this.el.inspFertility.textContent = `Soil ${avgNpk}% (${soilTier})`;

    if (bed.crop) {
      const def = CROP_BY_ID[bed.crop.cropId];
      const stageLabel = bed.crop.withered ? 'Withered' : GROWTH_STAGE_LABELS[bed.crop.stage] || 'Growing';
      this.el.inspTitle.textContent = def ? def.name : `Bed #${bed.id + 1}`;
      this.el.inspStage.textContent = `Stage ${bed.crop.stage + 1}/5 · ${stageLabel}`;

      const tags = [];
      if (bed.pollinated) tags.push('★ Pollinated');
      if (bed.soil.compostDays > 0) tags.push(`Compost ${bed.soil.compostDays}d`);
      if (bed.hasDripLine) tags.push('Drip Line');
      if (bed.hasCloche) tags.push('Cloche');
      if (bed.glasshouseCovered) tags.push('Glasshouse');
      if (bed.hasSprinkler) tags.push('Sprinkler');
      if (bed.hasBeehive) tags.push('Beehive');
      if (bed.soil.pests > 0.2) tags.push('Pests [6]');
      this.el.inspExtra.textContent = tags.join(' · ');
    } else {
      const advice = buildEmptyBedPlantingChoice(world, bed);
      this.el.inspTitle.textContent = `Empty Bed #${bed.id + 1}`;
      this.el.inspStage.textContent = bed.soil.weeds > 0.2 ? 'Clear Weeds [1]' : `${advice?.daysLeft ?? 12}d Left`;
      this.el.inspExtra.textContent = advice
        ? `${advice.fast.label}  vs  ${advice.season.label}`
        : 'Ready to Sow [2]';
    }
  }

  renderWorkshopBody(world) {
    if (this.workshopTab === 'build') {
      this.el.workshopBody.innerHTML = '';
      for (const upg of GARDEN_UPGRADES) {
        const ownedOnce =
          (upg.id === 'can_upgrade' && world.maxWaterCan >= 16) ||
          (upg.id === 'terrace_expand' && world.terraceExpanded) ||
          (upg.id === 'glasshouse' && world.hasGlasshouse);
        const inBag = world.structuresInventory[upg.id] || 0;

        const card = document.createElement('div');
        card.className = 'workshop-card';
        card.innerHTML = `
          <div>
            <div class="ws-card-head">
              <strong>${upg.name}</strong>
              <span class="ws-cost tabular">${ownedOnce ? 'Owned' : `${upg.cost}g`}</span>
            </div>
            <p class="ws-card-desc">${upg.desc}</p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="mini-tag">${inBag > 0 ? `${inBag} Ready to Place` : upg.badge}</span>
            <button class="ws-buy-btn" type="button" ${ownedOnce || world.gold < upg.cost ? 'disabled' : ''}>
              ${ownedOnce ? 'Completed' : inBag > 0 ? 'Buy Another' : `Craft (${upg.cost}g)`}
            </button>
          </div>
        `;
        card.querySelector('.ws-buy-btn').addEventListener('click', () => {
          this.callbacks.onBuyUpgrade(upg.id);
        });
        this.el.workshopBody.appendChild(card);
      }
      return;
    }

    if (this.workshopTab === 'orders') {
      this.el.workshopBody.innerHTML = '';
      for (const order of world.orders) {
        const prog = evaluateOrderProgress(order, world.harvest);
        const card = document.createElement('div');
        card.className = 'workshop-card';
        card.innerHTML = `
          <div>
            <div class="ws-card-head">
              <strong>${order.title}</strong>
              <span class="ws-cost tabular">+${order.rewardGold}g · +${order.ribbonPoints}★</span>
            </div>
            <p class="ws-card-desc"><em>${order.villager}</em> — ${order.blurb}</p>
            <div class="order-req-list" style="margin-top:6px;">
              ${prog.items
                .map(
                  (it) =>
                    `<span class="order-req-chip${it.met || order.completed ? ' met' : ''}">${it.shortName}: ${Math.min(it.have, it.need)}/${it.need}</span>`,
                )
                .join('')}
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="mini-tag">${order.completed ? '✓ Completed' : prog.ready ? 'Ready to Deliver!' : 'In Progress'}</span>
            <button class="ws-buy-btn" type="button" ${!prog.ready ? 'disabled' : ''}>
              ${order.completed ? 'Delivered' : `Deliver (+${order.rewardGold}g)`}
            </button>
          </div>
        `;
        card.querySelector('.ws-buy-btn').addEventListener('click', () => {
          this.callbacks.onDeliverOrder(order.id);
        });
        this.el.workshopBody.appendChild(card);
      }
      return;
    }

    // 24-Crop Botanical Almanac & Direct Seed Shop across all 4 seasons
    const grid = document.createElement('div');
    grid.className = 'almanac-grid';
    for (const crop of HEIRLOOM_CROPS) {
      const priceInfo = world.weatherMarket.getPriceInfo(crop.id);
      const qty = world.seeds[crop.id] || 0;
      const card = document.createElement('div');
      card.className = 'almanac-card';
      card.innerHTML = `
        <img class="crop-badge-img" src="${getCropIconDataUrl(crop.id)}" alt="${crop.name}" />
        <div class="almanac-card-info" style="flex:1;">
          <strong>${crop.name} (x${qty})</strong>
          <div>${crop.seasons.map((s) => s[0].toUpperCase() + s.slice(1)).join(' / ')} · ${crop.daysToGrow}d</div>
          <div>Seed ${crop.seedCost}g → Today ${priceInfo.price}g</div>
          <div style="color:#1c5b30;font-weight:800;">${crop.traitTag}</div>
          <div style="margin-top:4px;display:flex;gap:5px;">
            <button class="seed-buy-btn btn-almanac-buy" type="button">Buy (${crop.seedCost}g)</button>
            <button class="seed-buy-btn btn-almanac-equip" type="button">Equip Seed</button>
          </div>
        </div>
      `;
      card.querySelector('.btn-almanac-buy').addEventListener('click', () => this.callbacks.onBuySeed(crop.id));
      card.querySelector('.btn-almanac-equip').addEventListener('click', () => {
        this.callbacks.onSelectSeed(crop.id);
        this.closeWorkshop();
      });
      grid.appendChild(card);
    }
    this.el.workshopBody.innerHTML = '';
    this.el.workshopBody.appendChild(grid);
  }
}
