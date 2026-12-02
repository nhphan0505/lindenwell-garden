// Master garden simulation state: 12-to-16 raised cedar beds, 5 crop growth stages, structures,
// pollination auras, seed satchel, harvest basket, seasonal milestones, and overnight advanceDay().

import {
  CROP_BY_ID,
  DAYS_PER_SEASON,
  GARDEN_UPGRADES,
  GROWTH_STAGE_LABELS,
  HEIRLOOM_CROPS,
  SEASONS,
  SEASON_ORDER,
  getCropsForSeason,
} from '../data/crops-and-seasons.js';
import {
  COMPOST_COST_GOLD,
  applyCompostToSoil,
  applyShearsToSoil,
  applyTrowelToSoil,
  applyWateringToSoil,
  carrySoilToNextDay,
  computeOvernightGrowthFactor,
  createSoilBedState,
  depleteSoilAfterHarvest,
} from './soil-and-moisture.js';
import { HONEY_ITEM_ID, MARKET_EXTRA_ITEMS, WeatherAndMarketEngine, createSeededRng } from './weather-and-market.js';

export const GRID_COLS = 4;
export const GRID_ROWS = 4;
export const INITIAL_UNLOCKED_BEDS = 12;

export function computeCropStage(cropState, cropDef) {
  if (!cropState || !cropDef) return 0;
  const ratio = cropState.growthDays / Math.max(1, cropDef.daysToGrow);
  if (ratio >= 1.0) return 4;
  if (ratio >= 0.72) return 3;
  if (ratio >= 0.44) return 2;
  if (ratio >= 0.18) return 1;
  return 0;
}

export class GardenWorldState {
  constructor(seed = 20261202) {
    this.seed = seed >>> 0;
    this.rng = createSeededRng(this.seed + 7919);
    this.weatherMarket = new WeatherAndMarketEngine(this.seed);
    this.reset();
  }

  reset() {
    this.seasonIndex = 0;
    this.seasonId = SEASON_ORDER[0];
    this.day = 1;
    this.totalDaysPlayed = 1;
    this.year = 1;

    this.gold = 95;
    this.seasonEarnedGold = 0;
    this.seasonHarvestCount = 0;
    this.totalEarnedGold = 0;
    this.totalHarvests = 0;
    this.harvestedSpecies = new Set();

    this.maxWaterCan = 10;
    this.waterCanLevel = 10;
    this.terraceExpanded = false;

    // Seed satchel counts by crop id
    this.seeds = {};
    for (const crop of HEIRLOOM_CROPS) {
      this.seeds[crop.id] = 0;
    }
    this.seeds.dew_radish = 5;
    this.seeds.meadowbell_berry = 4;
    this.seeds.linden_lavender = 3;
    this.seeds.hearth_tomato = 2;
    this.seeds.treble_pea = 2;

    // Harvest basket: { [itemId]: { normal: number, starred: number } }
    this.harvest = {};
    this.structuresInventory = {
      sprinkler: 0,
      beehive: 0,
      cloche: 0,
    };
    this.pendingPlacementStructure = null;

    this.beds = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const id = row * GRID_COLS + col;
        this.beds.push({
          id,
          row,
          col,
          unlocked: id < INITIAL_UNLOCKED_BEDS,
          soil: createSoilBedState({
            tilled: true,
            moisture: 36 + ((id * 7) % 16),
            fertility: 76 + ((id * 5) % 14),
          }),
          crop: null,
          // Placeable structures attached to this bed
          hasSprinkler: false,
          hasBeehive: false,
          hasCloche: false,
          beehiveCharge: 0,
          // Derived daily aura flags
          pollinated: false,
          pestProtected: false,
          sprinklerCovered: false,
          visualShake: 0,
        });
      }
    }

    this.weatherMarket = new WeatherAndMarketEngine(this.seed);
    this.recomputeAdjacencyAuras();
    this.lastLedger = null;
  }

  getSeasonDef() {
    return SEASONS[this.seasonId] || SEASONS.spring;
  }

  getTodayWeather() {
    return this.weatherMarket.getWeatherForDay(this.seasonId, this.day);
  }

  getTomorrowWeather() {
    return this.weatherMarket.getTomorrowWeather(this.seasonId, this.day);
  }

  getBed(bedId) {
    return this.beds[bedId] || null;
  }

  getBedAt(row, col) {
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return null;
    return this.beds[row * GRID_COLS + col];
  }

  getOrthogonalNeighbors(bed) {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    const list = [];
    for (const [dr, dc] of dirs) {
      const nb = this.getBedAt(bed.row + dr, bed.col + dc);
      if (nb && nb.unlocked) list.push(nb);
    }
    return list;
  }

  /**
   * Recomputes pollination auras (blooming flowers & beehives), pest-ward zones (marigolds & mint),
   * and sprinkler coverage across every unlocked raised cedar bed.
   */
  recomputeAdjacencyAuras() {
    for (const bed of this.beds) {
      bed.pollinated = false;
      bed.pestProtected = false;
      bed.sprinklerCovered = bed.hasSprinkler;
    }

    for (const bed of this.beds) {
      if (!bed.unlocked) continue;
      const neighbors = this.getOrthogonalNeighbors(bed);

      if (bed.hasSprinkler) {
        bed.sprinklerCovered = true;
        for (const nb of neighbors) nb.sprinklerCovered = true;
      }

      if (bed.hasBeehive) {
        bed.pollinated = true;
        for (const nb of neighbors) nb.pollinated = true;
      }

      if (bed.crop) {
        const def = CROP_BY_ID[bed.crop.cropId];
        const stage = computeCropStage(bed.crop, def);
        if (def && def.pollinatorAura && stage >= 3) {
          for (const nb of neighbors) nb.pollinated = true;
        }
        if (def && def.repelsPests && stage >= 2) {
          bed.pestProtected = true;
          for (const nb of neighbors) nb.pestProtected = true;
        }
      }
    }
  }

  buySeed(cropId, qty = 1) {
    const def = CROP_BY_ID[cropId];
    if (!def) return { ok: false, reason: 'Unknown seed' };
    const totalCost = def.seedCost * qty;
    if (this.gold < totalCost) {
      return { ok: false, reason: `Need ${totalCost}g for ${def.shortName} seeds` };
    }
    this.gold -= totalCost;
    this.seeds[cropId] = (this.seeds[cropId] || 0) + qty;
    return { ok: true, crop: def, qty, spent: totalCost };
  }

  sowSeed(bedId, cropId) {
    const bed = this.getBed(bedId);
    const def = CROP_BY_ID[cropId];
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (!def) return { ok: false, reason: 'Choose a seed first' };
    if (bed.crop) return { ok: false, reason: 'Bed already planted' };
    if (bed.soil.weeds > 0.25) return { ok: false, reason: 'Clear weeds with Trowel [1] first' };
    if (!bed.soil.tilled) bed.soil.tilled = true;

    const inSeason = def.seasons.includes(this.seasonId);
    if (!inSeason && !bed.hasCloche) {
      return { ok: false, reason: `${def.shortName} needs ${def.seasons.join('/')} or a Glass Cloche` };
    }

    // Convenience auto-buy if satchel is at 0 and player can afford the seed
    let autoBought = false;
    if ((this.seeds[cropId] || 0) <= 0) {
      if (this.gold >= def.seedCost) {
        this.gold -= def.seedCost;
        autoBought = true;
      } else {
        return { ok: false, reason: `Out of ${def.shortName} seeds (${def.seedCost}g)` };
      }
    } else {
      this.seeds[cropId] -= 1;
    }

    bed.crop = {
      cropId,
      growthDays: 0,
      stage: 0,
      plantedDay: this.totalDaysPlayed,
      harvestCount: 0,
      pollinatedBonus: bed.pollinated,
      withered: false,
      swayPhase: this.rng() * Math.PI * 2,
    };
    bed.visualShake = 0.35;
    this.recomputeAdjacencyAuras();
    return { ok: true, bed, crop: def, autoBought };
  }

  waterBed(bedId) {
    const bed = this.getBed(bedId);
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (this.waterCanLevel <= 0) {
      return { ok: false, reason: 'Copper Can empty! Click the Stone Well to refill [R]' };
    }
    this.waterCanLevel = Math.max(0, this.waterCanLevel - 1);
    const res = applyWateringToSoil(bed.soil, 46);
    bed.visualShake = 0.2;
    return { ok: true, bed, soilState: res.state, delta: res.delta, remainingWater: this.waterCanLevel };
  }

  refillWaterCan() {
    const needed = this.maxWaterCan - this.waterCanLevel;
    this.waterCanLevel = this.maxWaterCan;
    return { ok: true, refilled: needed, level: this.waterCanLevel, max: this.maxWaterCan };
  }

  compostBed(bedId) {
    const bed = this.getBed(bedId);
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (this.gold < COMPOST_COST_GOLD) {
      return { ok: false, reason: `Compost costs ${COMPOST_COST_GOLD}g` };
    }
    this.gold -= COMPOST_COST_GOLD;
    const res = applyCompostToSoil(bed.soil);
    bed.visualShake = 0.25;
    return { ok: true, bed, ...res, spent: COMPOST_COST_GOLD };
  }

  trowelBed(bedId) {
    const bed = this.getBed(bedId);
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (bed.crop && bed.crop.withered) {
      bed.crop = null;
      bed.soil.tilled = true;
      bed.visualShake = 0.3;
      this.recomputeAdjacencyAuras();
      return { ok: true, bed, action: 'cleared_withered' };
    }
    const res = applyTrowelToSoil(bed.soil);
    if (res.ok) bed.visualShake = 0.25;
    return { ...res, bed };
  }

  shearsBed(bedId) {
    const bed = this.getBed(bedId);
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (bed.crop && bed.crop.withered) {
      bed.crop = null;
      bed.visualShake = 0.3;
      this.recomputeAdjacencyAuras();
      return { ok: true, bed, action: 'cleared_withered' };
    }
    const res = applyShearsToSoil(bed.soil);
    if (res.ok) {
      bed.visualShake = 0.25;
      return { ...res, bed };
    }
    // Pruning healthy multi-harvest crops gives a small vigor boost if not yet ripe
    if (bed.crop) {
      const def = CROP_BY_ID[bed.crop.cropId];
      if (def && bed.crop.stage < 4 && !bed.crop.prunedToday) {
        bed.crop.prunedToday = true;
        bed.crop.growthDays = Math.min(def.daysToGrow, bed.crop.growthDays + 0.35);
        bed.crop.stage = computeCropStage(bed.crop, def);
        bed.visualShake = 0.22;
        this.recomputeAdjacencyAuras();
        return { ok: true, bed, action: 'pruned_vigor', crop: def };
      }
    }
    return { ok: false, bed, reason: 'Nothing to prune on this bed' };
  }

  harvestBed(bedId) {
    const bed = this.getBed(bedId);
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (!bed.crop) return { ok: false, reason: 'No crop planted here' };
    const def = CROP_BY_ID[bed.crop.cropId];
    if (!def) return { ok: false, reason: 'Unknown crop' };
    const stage = computeCropStage(bed.crop, def);
    if (stage < 4) {
      return {
        ok: false,
        reason: `${def.shortName} is ${GROWTH_STAGE_LABELS[stage]} (needs more days)`,
      };
    }

    const isPollinated = bed.pollinated || bed.crop.pollinatedBonus;
    const isRichSoil = bed.soil.fertility >= 70 || bed.soil.compostDays > 0;
    let quantity = def.yieldBase;
    if (isPollinated && (this.rng() < 0.55 || def.yieldBase === 1)) {
      quantity += 1;
    }

    const isStarred = isPollinated || (isRichSoil && this.rng() < 0.45);
    this.addHarvestItem(def.id, quantity, isStarred);

    this.seasonHarvestCount += quantity;
    this.totalHarvests += quantity;
    this.harvestedSpecies.add(def.id);

    depleteSoilAfterHarvest(bed.soil, def.fertilityDraw);
    bed.visualShake = 0.42;

    let regrows = false;
    if (def.regrowDays > 0) {
      regrows = true;
      bed.crop.harvestCount += 1;
      bed.crop.growthDays = Math.max(0.5, def.daysToGrow - def.regrowDays);
      bed.crop.stage = computeCropStage(bed.crop, def);
      bed.crop.pollinatedBonus = bed.pollinated;
    } else {
      bed.crop = null;
    }

    this.recomputeAdjacencyAuras();
    return {
      ok: true,
      bed,
      crop: def,
      quantity,
      starred: isStarred,
      regrows,
    };
  }

  addHarvestItem(itemId, qty, starred = false) {
    if (!this.harvest[itemId]) {
      this.harvest[itemId] = { normal: 0, starred: 0 };
    }
    if (starred) {
      this.harvest[itemId].starred += qty;
    } else {
      this.harvest[itemId].normal += qty;
    }
  }

  getHarvestTotalCount() {
    let total = 0;
    for (const bucket of Object.values(this.harvest)) {
      total += (bucket.normal || 0) + (bucket.starred || 0);
    }
    return total;
  }

  getHarvestTotalValue() {
    let sum = 0;
    for (const [itemId, bucket] of Object.entries(this.harvest)) {
      const priceInfo = this.weatherMarket.getPriceInfo(itemId);
      sum += (bucket.normal || 0) * priceInfo.price;
      sum += (bucket.starred || 0) * Math.round(priceInfo.price * 1.35);
    }
    return sum;
  }

  sellHarvestItem(itemId, sellAllOfItem = false) {
    const bucket = this.harvest[itemId];
    if (!bucket || bucket.normal + bucket.starred <= 0) {
      return { ok: false, reason: 'None in basket' };
    }
    const priceInfo = this.weatherMarket.getPriceInfo(itemId);
    const starPrice = Math.round(priceInfo.price * 1.35);
    let earned = 0;
    let soldQty = 0;

    if (sellAllOfItem) {
      earned = bucket.normal * priceInfo.price + bucket.starred * starPrice;
      soldQty = bucket.normal + bucket.starred;
      bucket.normal = 0;
      bucket.starred = 0;
    } else if (bucket.starred > 0) {
      bucket.starred -= 1;
      earned = starPrice;
      soldQty = 1;
    } else {
      bucket.normal -= 1;
      earned = priceInfo.price;
      soldQty = 1;
    }

    if (bucket.normal + bucket.starred <= 0) {
      delete this.harvest[itemId];
    }

    this.gold += earned;
    this.seasonEarnedGold += earned;
    this.totalEarnedGold += earned;
    this.weatherMarket.recordMarketSale(itemId, soldQty);

    return { ok: true, itemId, soldQty, earned };
  }

  sellAllHarvest() {
    const itemIds = Object.keys(this.harvest);
    if (itemIds.length === 0) return { ok: false, earned: 0, soldQty: 0 };
    let totalEarned = 0;
    let totalQty = 0;
    for (const itemId of itemIds) {
      const res = this.sellHarvestItem(itemId, true);
      if (res.ok) {
        totalEarned += res.earned;
        totalQty += res.soldQty;
      }
    }
    return { ok: totalQty > 0, earned: totalEarned, soldQty: totalQty };
  }

  buyUpgrade(upgradeId) {
    const upg = GARDEN_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg) return { ok: false, reason: 'Unknown craft' };
    if (upg.id === 'can_upgrade' && this.maxWaterCan >= 16) {
      return { ok: false, reason: 'Copper Can already upgraded' };
    }
    if (upg.id === 'terrace_expand' && this.terraceExpanded) {
      return { ok: false, reason: 'All 16 Heritage Beds already unlocked' };
    }
    if (this.gold < upg.cost) {
      return { ok: false, reason: `Need ${upg.cost}g for ${upg.name}` };
    }

    this.gold -= upg.cost;

    if (upg.id === 'can_upgrade') {
      this.maxWaterCan = 16;
      this.waterCanLevel = 16;
      return { ok: true, upgrade: upg, immediate: true };
    }

    if (upg.id === 'terrace_expand') {
      this.terraceExpanded = true;
      for (const bed of this.beds) bed.unlocked = true;
      this.recomputeAdjacencyAuras();
      return { ok: true, upgrade: upg, immediate: true };
    }

    this.structuresInventory[upg.id] = (this.structuresInventory[upg.id] || 0) + 1;
    this.pendingPlacementStructure = upg.id;
    return { ok: true, upgrade: upg, immediate: false, placementMode: upg.id };
  }

  placeStructureOnBed(bedId, structureId = this.pendingPlacementStructure) {
    const bed = this.getBed(bedId);
    if (!bed || !bed.unlocked) return { ok: false, reason: 'Bed locked' };
    if (!structureId || (this.structuresInventory[structureId] || 0) <= 0) {
      return { ok: false, reason: 'No craft structure selected' };
    }

    if (structureId === 'sprinkler') {
      if (bed.hasSprinkler) return { ok: false, reason: 'Bed already has a Copper Sprinkler' };
      bed.hasSprinkler = true;
    } else if (structureId === 'beehive') {
      if (bed.hasBeehive) return { ok: false, reason: 'Bed already has a Cedar Beehive' };
      bed.hasBeehive = true;
    } else if (structureId === 'cloche') {
      if (bed.hasCloche) return { ok: false, reason: 'Bed already has a Glass Cloche' };
      bed.hasCloche = true;
    } else {
      return { ok: false, reason: 'Invalid structure' };
    }

    this.structuresInventory[structureId] -= 1;
    if (this.structuresInventory[structureId] <= 0) {
      this.pendingPlacementStructure = null;
    }
    bed.visualShake = 0.35;
    this.recomputeAdjacencyAuras();
    return { ok: true, bed, structureId };
  }

  /**
   * Executes a complete overnight simulation step:
   * - Carries living soil moisture, compost mulch, drainage, weeds & pests to the next day
   * - Applies Copper Sprinkler auto-watering & Beehive wildflower honey harvests
   * - Advances every hydrated crop smoothly through its 5 botanical growth stages
   * - Rolls tomorrow's Market Chalkboard Spotlight & price shifts
   * - Triggers Season Summary cleanly at the end of Day 12
   */
  advanceDay() {
    const closingSeasonId = this.seasonId;
    const closingDay = this.day;
    const isSeasonEnd = this.day >= DAYS_PER_SEASON;

    let nextSeasonIndex = this.seasonIndex;
    let nextDay = this.day + 1;
    if (isSeasonEnd) {
      nextSeasonIndex = (this.seasonIndex + 1) % SEASON_ORDER.length;
      nextDay = 1;
    }
    const nextSeasonId = SEASON_ORDER[nextSeasonIndex];
    const dawnWeather = this.weatherMarket.getWeatherForDay(nextSeasonId, nextDay);

    this.recomputeAdjacencyAuras();

    const report = {
      prevSeasonId: closingSeasonId,
      prevDay: closingDay,
      newSeasonId: nextSeasonId,
      newDay: nextDay,
      seasonEnded: isSeasonEnd,
      dawnWeather,
      maturedCrops: 0,
      progressedCrops: 0,
      dryStalled: 0,
      frostStalled: 0,
      waterloggedStalled: 0,
      sprinklerBeds: 0,
      rainBeds: 0,
      honeyHarvested: 0,
      weedsAppeared: 0,
      pestsAppeared: 0,
      events: [],
    };

    // 1. Evaluate overnight crop growth using yesterday's watered soil + dawn weather
    for (const bed of this.beds) {
      if (!bed.unlocked) continue;
      if (bed.crop && !bed.crop.withered) {
        const def = CROP_BY_ID[bed.crop.cropId];
        if (def) {
          bed.crop.prunedToday = false;
          const prevStage = computeCropStage(bed.crop, def);
          const inSeason = def.seasons.includes(nextSeasonId);

          if (isSeasonEnd && !inSeason && !bed.hasCloche) {
            bed.crop.withered = true;
          } else if (prevStage < 4) {
            const { factor, stalledReason } = computeOvernightGrowthFactor(
              bed.soil,
              def,
              dawnWeather,
              { hasCloche: bed.hasCloche, isInSeason: inSeason },
            );

            if (stalledReason === 'dry') report.dryStalled += 1;
            if (stalledReason === 'frost') report.frostStalled += 1;
            if (stalledReason === 'waterlogged') report.waterloggedStalled += 1;

            bed.crop.growthDays = Math.min(def.daysToGrow, bed.crop.growthDays + factor);
            const newStage = computeCropStage(bed.crop, def);
            bed.crop.stage = newStage;

            if (bed.pollinated) {
              bed.crop.pollinatedBonus = true;
            }
            if (newStage > prevStage) {
              report.progressedCrops += 1;
              if (newStage === 4) {
                report.maturedCrops += 1;
              }
            }
          }
        }
      }

      // 2. Beehive wildflower honey production every 2 days
      if (bed.hasBeehive) {
        bed.beehiveCharge += 1;
        if (bed.beehiveCharge >= 2) {
          bed.beehiveCharge = 0;
          this.addHarvestItem(HONEY_ITEM_ID, 1, true);
          report.honeyHarvested += 1;
        }
      }

      // 3. Soil moisture, drainage, compost & weed/pest carry-over to dawn
      const soilDelta = carrySoilToNextDay(bed.soil, {
        weatherDef: dawnWeather,
        hasCrop: Boolean(bed.crop),
        hasSprinkler: bed.sprinklerCovered,
        hasCloche: bed.hasCloche,
        pestProtected: bed.pestProtected,
        rng: this.rng,
      });

      if (soilDelta.sprinklerWatered) report.sprinklerBeds += 1;
      if (soilDelta.rainWatered) report.rainBeds += 1;
      if (soilDelta.weedSpawned) report.weedsAppeared += 1;
      if (soilDelta.pestSpawned) report.pestsAppeared += 1;
    }

    // Build human-friendly morning almanac notes
    if (report.maturedCrops > 0) {
      report.events.push(`${report.maturedCrops} heirloom bed${report.maturedCrops > 1 ? 's' : ''} ripened and are ready to harvest!`);
    }
    if (report.progressedCrops > report.maturedCrops) {
      const growing = report.progressedCrops - report.maturedCrops;
      report.events.push(`${growing} plant${growing > 1 ? 's' : ''} visibly grew to a new stage overnight.`);
    }
    if (report.rainBeds > 0) {
      report.events.push(`Morning rainshowers automatically watered ${report.rainBeds} garden beds.`);
    }
    if (report.sprinklerBeds > 0) {
      report.events.push(`Copper Sprinklers misted ${report.sprinklerBeds} beds at sunrise.`);
    }
    if (report.honeyHarvested > 0) {
      report.events.push(`Cedar Beehive produced ${report.honeyHarvested} jar${report.honeyHarvested > 1 ? 's' : ''} of ★ Linden Honey.`);
    }
    if (report.dryStalled > 0) {
      report.events.push(`${report.dryStalled} dry bed${report.dryStalled > 1 ? 's' : ''} slowed down — pour water with the Copper Can!`);
    }
    if (report.frostStalled > 0) {
      report.events.push(`Dew frost chilled ${report.frostStalled} tender bed${report.frostStalled > 1 ? 's' : ''}. Glass Cloches shield against frost.`);
    }
    if (report.waterloggedStalled > 0) {
      report.events.push(`${report.waterloggedStalled} overwatered bed${report.waterloggedStalled > 1 ? 's' : ''} slowed; soil drained gently overnight.`);
    }
    if (report.weedsAppeared > 0 || report.pestsAppeared > 0) {
      report.events.push(`Garden upkeep: ${report.weedsAppeared} weed sprout(s), ${report.pestsAppeared} pest cluster(s) spotted.`);
    }
    if (report.events.length === 0) {
      report.events.push('Peaceful dawn across Lindenwell Terrace. Soil moisture carried cleanly overnight.');
    }

    // Advance calendar clock & roll new Market prices
    if (!isSeasonEnd) {
      this.day = nextDay;
      this.totalDaysPlayed += 1;
      this.weatherMarket.rollDailyMarketPrices(this.seasonId, this.day);
    } else {
      // Save season summary data before transitioning on user click
      const seasonDef = this.getSeasonDef();
      report.seasonSummary = {
        seasonId: closingSeasonId,
        seasonName: seasonDef.name,
        fairName: seasonDef.fairName,
        earnedGold: this.seasonEarnedGold,
        goalGold: seasonDef.goalGold,
        harvestCount: this.seasonHarvestCount,
        goalHarvests: seasonDef.goalHarvests,
        speciesCount: this.harvestedSpecies.size,
        medal:
          this.seasonEarnedGold >= seasonDef.goalGold * 1.25
            ? 'Master Botanist Ribbon'
            : this.seasonEarnedGold >= seasonDef.goalGold
              ? 'Golden Trowel Medal'
              : 'Terrace Steward Crest',
      };
    }

    report.spotlightCrop = this.weatherMarket.getSpotlightCrop();
    report.spotlightPrice = this.weatherMarket.getPriceInfo(report.spotlightCrop.id);
    this.recomputeAdjacencyAuras();
    this.lastLedger = report;
    return report;
  }

  startNextSeason() {
    const nextIdx = (this.seasonIndex + 1) % SEASON_ORDER.length;
    if (nextIdx === 0) this.year += 1;
    this.seasonIndex = nextIdx;
    this.seasonId = SEASON_ORDER[nextIdx];
    this.day = 1;
    this.totalDaysPlayed += 1;
    this.seasonEarnedGold = 0;
    this.seasonHarvestCount = 0;

    // Gift 3 starter seeds of the new season's signature crops so players transition smoothly
    const seasonal = getCropsForSeason(this.seasonId);
    if (seasonal[0]) this.seeds[seasonal[0].id] = (this.seeds[seasonal[0].id] || 0) + 3;
    if (seasonal[1]) this.seeds[seasonal[1].id] = (this.seeds[seasonal[1].id] || 0) + 2;

    this.weatherMarket.generateSeasonForecast(this.seasonId);
    this.weatherMarket.rollDailyMarketPrices(this.seasonId, 1);
    this.recomputeAdjacencyAuras();
  }

  getItemDisplayDef(itemId) {
    return CROP_BY_ID[itemId] || MARKET_EXTRA_ITEMS[itemId] || null;
  }
}
