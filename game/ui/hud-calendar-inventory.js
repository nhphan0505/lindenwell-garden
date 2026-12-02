// Ultra-tidy 4-edge Sunlit Botanical Vellum HUD controller:
// Top Season Calendar Ribbon, Left Seed Satchel, Right Harvest Basket, Bottom Oak Tool Dock,
// Bed Inspector pill, End-of-Day Morning Ledger, Workshop & 15-Crop Almanac, and Season Summary.

import {
  CROP_BY_ID,
  DAYS_PER_SEASON,
  GARDEN_UPGRADES,
  GROWTH_STAGE_LABELS,
  HEIRLOOM_CROPS,
  SEASONS,
  TOOL_DEFS,
} from '../data/crops-and-seasons.js';
import { getCropIconDataUrl } from '../rendering/botanical-crop-sprites.js';
import { loadBestAlmanacRecord } from '../simulation/garden-presets-and-save.js';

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
    this.seedFilter = 'season';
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
      tabSeedsSeason: document.getElementById('tab-seeds-season'),
      tabSeedsAll: document.getElementById('tab-seeds-all'),
      seedList: document.getElementById('seed-list'),
      basketCountTag: document.getElementById('basket-count-tag'),
      spotlightCropName: document.getElementById('spotlight-crop-name'),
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

    this.bindEvents();
  }

  bindEvents() {
    this.el.btnPlayNew.addEventListener('click', () => this.callbacks.onStartNewGame());
    this.el.btnPlayContinue.addEventListener('click', () => this.callbacks.onContinueGame());
    this.el.btnEndDay.addEventListener('click', () => this.callbacks.onEndDay());
    this.el.btnAudio.addEventListener('click', () => this.callbacks.onToggleAudio());
    this.el.btnAlmanac.addEventListener('click', () => this.openWorkshop('almanac'));
    this.el.btnWorkshop.addEventListener('click', () => this.openWorkshop('build'));
    this.el.btnWorkshopClose.addEventListener('click', () => this.closeWorkshop());
    this.el.btnSellAll.addEventListener('click', () => this.callbacks.onSellAll());
    this.el.btnLedgerContinue.addEventListener('click', () => this.callbacks.onDismissLedger());
    this.el.btnSeasonNext.addEventListener('click', () => this.callbacks.onAdvanceSeason());
    this.el.btnSeasonRestart.addEventListener('click', () => this.callbacks.onStartNewGame());

    this.el.tabSeedsSeason.addEventListener('click', () => {
      this.seedFilter = 'season';
      this.el.tabSeedsSeason.classList.add('active');
      this.el.tabSeedsAll.classList.remove('active');
      this.callbacks.onRequestSync();
    });

    this.el.tabSeedsAll.addEventListener('click', () => {
      this.seedFilter = 'all';
      this.el.tabSeedsAll.classList.add('active');
      this.el.tabSeedsSeason.classList.remove('active');
      this.callbacks.onRequestSync();
    });

    this.el.tabWsBuild.addEventListener('click', () => {
      this.workshopTab = 'build';
      this.el.tabWsBuild.classList.add('active');
      this.el.tabWsAlmanac.classList.remove('active');
      this.callbacks.onRequestSync();
    });

    this.el.tabWsAlmanac.addEventListener('click', () => {
      this.workshopTab = 'almanac';
      this.el.tabWsAlmanac.classList.add('active');
      this.el.tabWsBuild.classList.remove('active');
      this.callbacks.onRequestSync();
    });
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
      <div class="ledger-stat-box"><span>Auto-Watered</span><strong class="tabular">${report.rainBeds + report.sprinklerBeds}</strong></div>
      <div class="ledger-stat-box"><span>Honey Jars</span><strong class="tabular">${report.honeyHarvested}</strong></div>
    `;

    this.el.ledgerEvents.innerHTML = report.events
      .map((line) => `<li><span>✦</span><span>${line}</span></li>`)
      .join('');

    this.el.ledgerMarketNote.innerHTML = `
      <strong>Market Chalkboard Spotlight (+35%):</strong>
      ${report.spotlightCrop.name} is selling at <strong>${report.spotlightPrice.price}g</strong> each today!
    `;
  }

  showSeasonSummary(summary) {
    this.el.seasonSummaryTitle.textContent = `${summary.fairName} Complete`;
    this.el.seasonSummaryMedal.textContent = summary.medal;
    this.el.seasonSummaryDesc.textContent =
      summary.earnedGold >= summary.goalGold
        ? `Your sunlit terrace dazzled the ${summary.fairName}! Fresh heirloom seeds await for the coming season.`
        : `You tended Lindenwell Terrace faithfully through ${summary.seasonName}. Carry your structures, soil care, and gold forward into the next season!`;

    this.el.seasonSummaryStats.innerHTML = `
      <div class="ledger-stat-box"><span>Season Gold</span><strong class="tabular">${summary.earnedGold}g</strong></div>
      <div class="ledger-stat-box"><span>Fair Goal</span><strong class="tabular">${summary.goalGold}g</strong></div>
      <div class="ledger-stat-box"><span>Harvests</span><strong class="tabular">${summary.harvestCount}</strong></div>
      <div class="ledger-stat-box"><span>Species Grown</span><strong class="tabular">${summary.speciesCount} / 15</strong></div>
    `;
  }

  /**
   * Synchronizes every HUD surface with the live GardenWorldState and GardenerHandController.
   */
  syncAll(world, hand) {
    const season = world.getSeasonDef();
    this.el.app.dataset.season = world.seasonId;

    // 1. Top Season Calendar & Weather Ribbon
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

    // Goal & Gold
    this.el.goalTitle.textContent = season.fairName;
    this.el.goalNumbers.textContent = `${world.seasonEarnedGold}/${season.goalGold}g`;
    const pct = Math.min(100, Math.round((world.seasonEarnedGold / Math.max(1, season.goalGold)) * 100));
    this.el.goalBarFill.style.width = `${pct}%`;
    this.el.goldValue.textContent = `${world.gold}g`;

    // 2. Left Seed Satchel Drawer
    this.el.seedSeasonTag.textContent = season.name;
    const shownSeeds = HEIRLOOM_CROPS.filter((crop) =>
      this.seedFilter === 'all' ? true : crop.seasons.includes(world.seasonId),
    );
    this.el.seedList.innerHTML = '';
    for (const crop of shownSeeds) {
      const qty = world.seeds[crop.id] || 0;
      const inSeason = crop.seasons.includes(world.seasonId);
      const isSelected = hand.activeSeedId === crop.id && hand.activeTool === 'seeds';
      const row = document.createElement('div');
      row.className = `seed-packet-row${isSelected ? ' active' : ''}${inSeason ? '' : ' off-season'}`;
      row.dataset.cropId = crop.id;

      const traitMark = crop.pollinatorAura ? '✿ Bee' : crop.regrowDays > 0 ? '↻ Multi' : crop.frostHardy ? '❄ Hardy' : '';
      row.innerHTML = `
        <img class="crop-badge-img" src="${getCropIconDataUrl(crop.id)}" alt="${crop.shortName}" />
        <div class="seed-info">
          <span class="seed-name">${crop.shortName}</span>
          <span class="seed-meta">
            <span>${crop.daysToGrow}d</span>
            ${traitMark ? `<span class="seed-trait-dot">${traitMark}</span>` : ''}
          </span>
        </div>
        <div class="seed-controls">
          <span class="seed-qty tabular${qty === 0 ? ' empty' : ''}">x${qty}</span>
          <button class="seed-buy-btn tabular" type="button" title="Buy 1 ${crop.name} seed for ${crop.seedCost}g">+${crop.seedCost}g</button>
        </div>
      `;

      row.addEventListener('click', (ev) => {
        if (ev.target.closest('.seed-buy-btn')) return;
        this.callbacks.onSelectSeed(crop.id);
      });

      row.querySelector('.seed-buy-btn').addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.callbacks.onBuySeed(crop.id);
      });

      this.el.seedList.appendChild(row);
    }

    // 3. Right Harvest Basket & Market Trends
    const totalHarvestItems = world.getHarvestTotalCount();
    const totalHarvestValue = world.getHarvestTotalValue();
    this.el.basketCountTag.textContent = `${totalHarvestItems}`;
    const spotCrop = world.weatherMarket.getSpotlightCrop();
    const spotInfo = world.weatherMarket.getPriceInfo(spotCrop.id);
    this.el.spotlightCropName.textContent = `${spotCrop.shortName} · ${spotInfo.price}g ▲`;

    this.el.harvestList.innerHTML = '';
    const harvestEntries = Object.entries(world.harvest).filter(
      ([, bucket]) => (bucket.normal || 0) + (bucket.starred || 0) > 0,
    );

    if (harvestEntries.length === 0) {
      this.el.harvestList.innerHTML = `
        <div class="basket-empty-state">
          Harvest ripe Stage 5 crops with <strong>Basket [4]</strong> to sell at today's market rates.
        </div>
      `;
    } else {
      for (const [itemId, bucket] of harvestEntries) {
        const def = world.getItemDisplayDef(itemId);
        if (!def) continue;
        const pInfo = world.weatherMarket.getPriceInfo(itemId);
        const qty = (bucket.normal || 0) + (bucket.starred || 0);
        const trendCls = pInfo.delta > 0 ? 'trend-up' : pInfo.delta < 0 ? 'trend-down' : 'trend-flat';
        const trendText = pInfo.delta > 0 ? `▲+${pInfo.delta}g` : pInfo.delta < 0 ? `▼${pInfo.delta}g` : '•';

        const row = document.createElement('div');
        row.className = 'harvest-item-row';
        row.title = `Click to sell 1 ${def.name} (${pInfo.price}g base, ★ +35%)`;
        row.innerHTML = `
          <img class="crop-badge-img" src="${getCropIconDataUrl(itemId)}" alt="${def.shortName}" />
          <div class="seed-info">
            <span class="seed-name">${def.shortName}</span>
            <span class="harvest-price-line tabular">
              <span>${pInfo.price}g</span>
              <span class="${trendCls}">${trendText}</span>
            </span>
          </div>
          <div class="harvest-count-pill tabular">
            <div>x${qty}</div>
            ${bucket.starred > 0 ? `<div class="harvest-star-badge">★${bucket.starred}</div>` : ''}
          </div>
        `;
        row.addEventListener('click', () => this.callbacks.onSellItem(itemId));
        this.el.harvestList.appendChild(row);
      }
    }

    this.el.btnSellAll.disabled = totalHarvestItems === 0;
    this.el.sellAllValue.textContent = `${totalHarvestValue}g`;

    // 4. Bottom Centered Oak Tool Dock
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

    // 5. Workshop & Botanical Almanac Modal content (when open)
    if (!this.el.workshopOverlay.classList.contains('hidden')) {
      this.renderWorkshopBody(world);
    }

    // 6. Live Bed Inspector pill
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
    if (bed.crop) {
      const def = CROP_BY_ID[bed.crop.cropId];
      const stageLabel = bed.crop.withered ? 'Withered' : GROWTH_STAGE_LABELS[bed.crop.stage] || 'Growing';
      this.el.inspTitle.textContent = def ? def.name : `Bed #${bed.id + 1}`;
      this.el.inspStage.textContent = `Stage ${bed.crop.stage + 1}/5 · ${stageLabel}`;
    } else {
      this.el.inspTitle.textContent = `Cedar Bed #${bed.id + 1}`;
      this.el.inspStage.textContent = bed.soil.weeds > 0.2 ? 'Weeds (Use Trowel)' : 'Ready to Sow';
    }

    const mText = bed.soil.waterlogged ? `${Math.round(bed.soil.moisture)}% Wet!` : `${Math.round(bed.soil.moisture)}%`;
    this.el.inspMoisture.textContent = `Water ${mText}`;
    this.el.inspFertility.textContent = `Soil ${Math.round(bed.soil.fertility)}%`;

    const tags = [];
    if (bed.pollinated) tags.push('★ Pollinated');
    if (bed.soil.compostDays > 0) tags.push(`Compost ${bed.soil.compostDays}d`);
    if (bed.hasCloche) tags.push('Glass Cloche');
    if (bed.hasSprinkler) tags.push('Sprinkler');
    if (bed.hasBeehive) tags.push('Beehive');
    if (bed.soil.pests > 0.2) tags.push('Pests (Shears)');
    this.el.inspExtra.textContent = tags.join(' · ');
  }

  renderWorkshopBody(world) {
    if (this.workshopTab === 'build') {
      this.el.workshopBody.innerHTML = '';
      for (const upg of GARDEN_UPGRADES) {
        const ownedOnce =
          (upg.id === 'can_upgrade' && world.maxWaterCan >= 16) ||
          (upg.id === 'terrace_expand' && world.terraceExpanded);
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

    // 15-Crop Botanical Almanac View
    const grid = document.createElement('div');
    grid.className = 'almanac-grid';
    for (const crop of HEIRLOOM_CROPS) {
      const priceInfo = world.weatherMarket.getPriceInfo(crop.id);
      const card = document.createElement('div');
      card.className = 'almanac-card';
      card.innerHTML = `
        <img class="crop-badge-img" src="${getCropIconDataUrl(crop.id)}" alt="${crop.name}" />
        <div class="almanac-card-info">
          <strong>${crop.name}</strong>
          <div>${crop.seasons.map((s) => s[0].toUpperCase() + s.slice(1)).join(' / ')} · ${crop.daysToGrow}d</div>
          <div>Seed ${crop.seedCost}g → Today ${priceInfo.price}g</div>
          <div style="color:#2d6134;font-weight:700;">${crop.traitTag}</div>
        </div>
      `;
      grid.appendChild(card);
    }
    this.el.workshopBody.innerHTML = '';
    this.el.workshopBody.appendChild(grid);
  }
}
