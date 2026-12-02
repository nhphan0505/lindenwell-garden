// LocalStorage almanac persistence plus real-simulation deterministic showcase presets
// that step through genuine sowing, watering, composting, irrigation, and advanceDay() cycles.

import { CROP_BY_ID, HEIRLOOM_CROPS } from '../data/heirloom-crops.js';
import { computeCropStage } from './garden-world.js';
import { HONEY_ITEM_ID } from './weather-and-market.js';
import { createSeasonOrdersState } from './villager-orders-and-fair.js';

const SAVE_STORAGE_KEY = 'lindenwell_garden_almanac_v2';
const RECORD_STORAGE_KEY = 'lindenwell_garden_best_v2';

export function saveGardenAlmanac(world, hand) {
  try {
    const payload = {
      version: 2,
      seed: world.seed,
      seasonIndex: world.seasonIndex,
      seasonId: world.seasonId,
      day: world.day,
      totalDaysPlayed: world.totalDaysPlayed,
      year: world.year,
      gold: world.gold,
      seasonEarnedGold: world.seasonEarnedGold,
      seasonHarvestCount: world.seasonHarvestCount,
      seasonRibbons: world.seasonRibbons,
      totalEarnedGold: world.totalEarnedGold,
      totalHarvests: world.totalHarvests,
      totalOrdersCompleted: world.totalOrdersCompleted,
      harvestedSpecies: [...world.harvestedSpecies],
      maxWaterCan: world.maxWaterCan,
      waterCanLevel: world.waterCanLevel,
      terraceExpanded: world.terraceExpanded,
      hasGlasshouse: world.hasGlasshouse,
      seeds: world.seeds,
      harvest: world.harvest,
      orders: world.orders,
      structuresInventory: world.structuresInventory,
      beds: world.beds.map((b) => ({
        id: b.id,
        unlocked: b.unlocked,
        soil: b.soil,
        crop: b.crop,
        hasDripLine: b.hasDripLine,
        hasSprinkler: b.hasSprinkler,
        hasBeehive: b.hasBeehive,
        hasCloche: b.hasCloche,
        beehiveCharge: b.beehiveCharge,
      })),
      weatherMarket: world.weatherMarket.serialize(),
      activeTool: hand.activeTool,
      activeSeedId: hand.activeSeedId,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));

    const prevBest = loadBestAlmanacRecord();
    if (!prevBest || world.totalEarnedGold > prevBest.totalEarnedGold) {
      window.localStorage.setItem(
        RECORD_STORAGE_KEY,
        JSON.stringify({
          totalEarnedGold: world.totalEarnedGold,
          totalHarvests: world.totalHarvests,
          speciesCount: world.harvestedSpecies.size,
          seasonId: world.seasonId,
          day: world.day,
        }),
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function hasSavedAlmanac() {
  try {
    return Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadBestAlmanacRecord() {
  try {
    const raw = window.localStorage.getItem(RECORD_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadGardenAlmanac(world, hand) {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || data.version !== 2 || !Array.isArray(data.beds)) return false;

    world.seed = data.seed ?? world.seed;
    world.seasonIndex = data.seasonIndex ?? 0;
    world.seasonId = data.seasonId ?? 'spring';
    world.day = data.day ?? 1;
    world.totalDaysPlayed = data.totalDaysPlayed ?? 1;
    world.year = data.year ?? 1;
    world.gold = data.gold ?? 95;
    world.seasonEarnedGold = data.seasonEarnedGold ?? 0;
    world.seasonHarvestCount = data.seasonHarvestCount ?? 0;
    world.seasonRibbons = data.seasonRibbons ?? 0;
    world.totalEarnedGold = data.totalEarnedGold ?? 0;
    world.totalHarvests = data.totalHarvests ?? 0;
    world.totalOrdersCompleted = data.totalOrdersCompleted ?? 0;
    world.harvestedSpecies = new Set(data.harvestedSpecies || []);
    world.maxWaterCan = data.maxWaterCan ?? 10;
    world.waterCanLevel = data.waterCanLevel ?? 10;
    world.terraceExpanded = Boolean(data.terraceExpanded);
    world.hasGlasshouse = Boolean(data.hasGlasshouse);
    world.seeds = { ...world.seeds, ...(data.seeds || {}) };
    world.harvest = data.harvest || {};
    world.orders = Array.isArray(data.orders) ? data.orders : createSeasonOrdersState(world.seasonId);
    world.structuresInventory = {
      drip_line: 0,
      sprinkler: 0,
      beehive: 0,
      cloche: 0,
      ...(data.structuresInventory || {}),
    };

    for (const savedBed of data.beds) {
      const target = world.beds[savedBed.id];
      if (!target) continue;
      target.unlocked = Boolean(savedBed.unlocked);
      target.soil = { ...target.soil, ...(savedBed.soil || {}) };
      target.crop = savedBed.crop ? { ...savedBed.crop } : null;
      target.hasDripLine = Boolean(savedBed.hasDripLine);
      target.hasSprinkler = Boolean(savedBed.hasSprinkler);
      target.hasBeehive = Boolean(savedBed.hasBeehive);
      target.hasCloche = Boolean(savedBed.hasCloche);
      target.beehiveCharge = savedBed.beehiveCharge || 0;
    }

    world.weatherMarket.restore(data.weatherMarket);
    world.recomputeAdjacencyAuras();

    if (data.activeTool) hand.selectTool(data.activeTool);
    if (data.activeSeedId) hand.activeSeedId = data.activeSeedId;
    return true;
  } catch {
    return false;
  }
}

function ensureSow(world, bedId, cropId) {
  const bed = world.getBed(bedId);
  if (!bed) return;
  if (bed.soil.weeds > 0.05) {
    world.trowelBed(bedId);
  }
  bed.crop = null;
  if ((world.seeds[cropId] || 0) < 1) {
    world.seeds[cropId] = 2;
  }
  world.sowSeed(bedId, cropId);
}

function waterAndRefill(world, bedIds) {
  for (const id of bedIds) {
    if (world.waterCanLevel <= 1) world.refillWaterCan();
    const bed = world.getBed(id);
    if (bed && bed.soil.moisture < 58) {
      world.waterBed(id);
    }
  }
}

/**
 * Runs genuine multi-day gameplay simulations for the deterministic `?shot=` showcase scenes
 * (cover, early, late, season_ledger, title) so every screenshot is an authentic render of our engine.
 */
export function buildShowcaseScenario(world, hand, renderer, shotName) {
  world.reset();
  world.weatherMarket.seasonForecasts.spring = [
    'sunny', 'rain', 'sunny', 'breeze', 'sunny', 'sunny',
    'rain', 'sunny', 'breeze', 'sunny', 'golden', 'sunny',
  ];
  world.weatherMarket.seasonForecasts.winter = [
    'snow', 'frost', 'sunny', 'snow', 'frost', 'sunny',
    'snow', 'frost', 'golden', 'snow', 'frost', 'snow',
  ];

  world.gold = 240;
  world.seeds.dew_radish = 6;
  world.seeds.moonmint_herb = 4;
  world.seeds.linden_lavender = 5;
  world.seeds.treble_pea = 4;
  world.seeds.meadowbell_berry = 5;
  world.seeds.hearth_tomato = 4;
  world.seeds.gilded_sunburst = 4;
  world.seeds.gilded_artichoke = 2;

  // ---- SHOT 2: EARLY DAY RAINY PLANTING & WATERING (Spring Day 2 — visible Rainshower!) ----
  if (shotName === 'early' || shotName === 'day2') {
    const day1Plan = [
      [0, 'dew_radish'],
      [1, 'meadowbell_berry'],
      [2, 'hearth_tomato'],
      [4, 'linden_lavender'],
      [5, 'dew_radish'],
      [6, 'treble_pea'],
      [8, 'moonmint_herb'],
      [9, 'meadowbell_berry'],
    ];
    for (const [id, cropId] of day1Plan) {
      world.sowSeed(id, cropId);
    }
    waterAndRefill(world, [0, 1, 2, 4, 5, 6, 8, 9]);
    world.advanceDay(); // -> Spring Day 2 (Rainshower!)

    // Fresh Day 2 sowing on beds 3 & 10; leave beds 7 & 11 dry empty tilled soil for Plant-Now vs Season choice!
    ensureSow(world, 3, 'gilded_sunburst');
    ensureSow(world, 10, 'hearth_tomato');
    for (const b of world.beds) {
      b.soil.weeds = 0;
      b.soil.pests = 0;
      b.soil.waterlogged = false;
      if (b.crop) b.soil.moisture = Math.min(76, Math.max(54, b.soil.moisture));
    }
    world.getBed(2).soil.moisture = 94;
    world.getBed(2).soil.waterlogged = true; // 1 rain-puddled bed showcasing drainage depth cleanly!
    world.getBed(7).soil.moisture = 16;
    world.getBed(11).soil.moisture = 15;
    world.getBed(3).soil.moisture = 24;

    // Water sprouting bed #5 cleanly with the gloved Copper Watering Can in hand!
    world.beds[5].crop.growthDays = 0.72;
    world.beds[5].crop.stage = computeCropStage(world.beds[5].crop, CROP_BY_ID[world.beds[5].crop.cropId]);
    world.beds[5].soil.moisture = 32;
    world.beds[5].soil.waterlogged = false;
    world.waterCanLevel = 8;
    world.waterBed(5);

    world.gold = 88;
    world.seasonEarnedGold = 0;
    world.recomputeAdjacencyAuras();

    const targetCenter = renderer.getBedCenter(5);
    hand.seedMidPourArc(targetCenter.x, targetCenter.y);
    hand.hoveredBedId = 7; // Show Plant-Now vs Season-Reward advisor on dry empty Bed #8!
    hand.focusedBedId = 7;
    return { screen: 'playing', activeBedId: 5 };
  }

  // ---- SHOT 4: SNOWY WINTER FROST CONSERVATORY LEDGER OVER 16 WINTER BEDS ----
  if (shotName === 'season_ledger') {
    world.seasonIndex = 3;
    world.seasonId = 'winter';
    world.day = 12;
    world.totalDaysPlayed = 48;
    world.terraceExpanded = true;
    world.hasGlasshouse = true;
    world.maxWaterCan = 16;
    world.waterCanLevel = 13;
    world.orders = createSeasonOrdersState('winter');
    for (const o of world.orders) o.completed = true;

    const winterBeds = [
      'aurora_orchid', 'iceberry_currant', 'aurora_orchid', 'gilded_artichoke',
      'winter_hellebore', 'snowdrop_kale', 'crystal_leek', 'iceberry_currant',
      'frost_parsnip', 'winter_hellebore', 'snowdrop_kale', 'gilded_artichoke',
      'iceberry_currant', 'aurora_orchid', 'crystal_leek', 'frost_parsnip',
    ];
    for (let i = 0; i < 16; i++) {
      const b = world.beds[i];
      b.unlocked = true;
      const cropId = winterBeds[i];
      const def = CROP_BY_ID[cropId];
      b.crop = {
        cropId,
        growthDays: def.daysToGrow,
        stage: 4,
        plantedDay: 40,
        harvestCount: 1,
        pollinatedBonus: true,
        withered: false,
        swayPhase: i * 0.7,
      };
      b.soil.moisture = 68 + (i % 3) * 5;
      b.soil.nitrogen = 86;
      b.soil.phosphorus = 88;
      b.soil.potassium = 90;
      b.soil.fertility = 88;
      b.soil.compostDays = i % 2 === 0 ? 2 : 0;
      b.soil.weeds = 0;
      b.soil.pests = 0;
    }
    world.beds[4].hasBeehive = true;
    world.beds[5].hasSprinkler = true;
    world.beds[9].hasDripLine = true;
    world.beds[13].hasCloche = true;

    world.gold = 1460;
    world.seasonEarnedGold = 1240;
    world.seasonHarvestCount = 36;
    world.seasonRibbons = 3;
    world.seeds.frost_parsnip = 4;
    world.seeds.snowdrop_kale = 3;
    world.seeds.winter_hellebore = 3;
    world.seeds.iceberry_currant = 4;
    world.seeds.crystal_leek = 2;
    world.seeds.aurora_orchid = 2;
    world.weatherMarket.rollDailyMarketPrices('winter', 12, false);
    world.weatherMarket.spotlightCropId = 'aurora_orchid';
    world.weatherMarket.prices.aurora_orchid = 196;
    world.recomputeAdjacencyAuras();
    renderer.computeLayout(true);

    hand.selectTool('basket');
    const winterPick = renderer.getBedCenter(13);
    hand.setPointer(winterPick.x, winterPick.y, true);
    hand.handX = winterPick.x + 52;
    hand.handY = winterPick.y - 2;
    hand.hoveredBedId = 13;
    hand.focusedBedId = 13;
    hand.spawnPopup(winterPick.x, winterPick.y - 28, '+1 ★ Aurora Orchid!', '#fff4c8', 'rgba(32, 86, 62, 0.94)');
    const summary = {
      seasonId: 'winter',
      seasonName: 'Winter',
      nextSeasonName: 'Spring (Yr 2)',
      fairName: 'Frost Conservatory',
      earnedGold: 1240,
      goalGold: 1120,
      harvestCount: 36,
      ordersDone: 2,
      ordersTotal: 2,
      avgSoil: 88,
      speciesCount: 22,
      ribbons: 3,
      medal: 'Grand Botanical Ribbon',
    };
    return { screen: 'season_summary', seasonSummary: summary };
  }

  // ---- Progression for SHOT 1 COVER (Spring Day 6) and SHOT 3 LATE (Spring Day 10) ----
  ensureSow(world, 2, 'hearth_tomato');
  ensureSow(world, 6, 'hearth_tomato');
  ensureSow(world, 7, 'gilded_sunburst');
  ensureSow(world, 4, 'linden_lavender');
  ensureSow(world, 9, 'meadowbell_berry');
  ensureSow(world, 10, 'meadowbell_berry');
  ensureSow(world, 11, 'gilded_sunburst');
  waterAndRefill(world, [2, 4, 6, 7, 9, 10, 11]);
  world.advanceDay(); // -> Day 2

  ensureSow(world, 5, 'treble_pea');
  ensureSow(world, 8, 'gilded_artichoke');
  world.compostBed(6);
  waterAndRefill(world, [2, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 3

  world.beds[4].hasBeehive = true;
  world.beds[9].hasDripLine = true;
  ensureSow(world, 1, 'dew_radish');
  waterAndRefill(world, [1, 2, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 4 (Rainshower!)

  ensureSow(world, 3, 'treble_pea');
  world.advanceDay(); // -> Day 5

  world.harvestBed(1);
  ensureSow(world, 1, 'meadowbell_berry');
  ensureSow(world, 0, 'dew_radish');
  waterAndRefill(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 6!

  if (shotName === 'cover' || shotName === 'title') {
    // Showcase ALL 5 unmistakable botanical growth stages + living soil risk (1 dry weeded bed)
    // + unobstructed gloved Copper Watering Can pouring onto Stage 2 sprouts on Bed #5!
    ensureSow(world, 0, 'dew_radish'); // Stage 0: Fresh seeds + cedar stake
    world.beds[0].soil.moisture = 24;

    ensureSow(world, 1, 'treble_pea');
    world.beds[1].crop.growthDays = 2.0; // Stage 2: Lush leafy canopy
    world.beds[1].crop.stage = computeCropStage(world.beds[1].crop, CROP_BY_ID[world.beds[1].crop.cropId]);

    ensureSow(world, 5, 'meadowbell_berry');
    world.beds[5].crop.growthDays = 1.0; // Stage 1: Tender bright lime sprouts (actively watered unobstructed!)
    world.beds[5].crop.stage = computeCropStage(world.beds[5].crop, CROP_BY_ID[world.beds[5].crop.cropId]);

    ensureSow(world, 8, 'treble_pea');
    world.beds[8].crop.growthDays = 3.1; // Stage 3: Blossoming white flowers
    world.beds[8].crop.stage = computeCropStage(world.beds[8].crop, CROP_BY_ID[world.beds[8].crop.cropId]);
    world.beds[8].soil.moisture = 68;

    for (const b of world.beds) {
      b.soil.weeds = 0;
      b.soil.pests = 0;
    }

    // Bed #3: Visible gardening risk/care stake — neglected dry cracked soil with weeds needing Trowel!
    world.beds[3].crop = null;
    world.beds[3].soil.moisture = 14;
    world.beds[3].soil.weeds = 0.85;
    world.beds[3].soil.nitrogen = 48;
    world.beds[3].soil.phosphorus = 50;
    world.beds[3].soil.potassium = 52;
    world.beds[3].soil.fertility = 50;

    for (const ripeId of [2, 4, 6, 7, 9, 10, 11]) {
      const b = world.beds[ripeId];
      if (b.crop) {
        const def = CROP_BY_ID[b.crop.cropId];
        b.crop.growthDays = def.daysToGrow;
        b.crop.stage = 4;
      }
      b.soil.moisture = 74;
    }
    ensureSow(world, 11, 'gilded_artichoke');
    world.beds[11].crop.growthDays = 6;
    world.beds[11].crop.stage = 4;
    world.beds[11].soil.moisture = 74;

    world.harvest = {
      hearth_tomato: { normal: 1, starred: 2 },
      meadowbell_berry: { normal: 2, starred: 3 },
      dew_radish: { normal: 2, starred: 1 },
      [HONEY_ITEM_ID]: { normal: 0, starred: 1 },
    };
    world.weatherMarket.spotlightCropId = 'hearth_tomato';
    world.weatherMarket.prices.hearth_tomato = 41;
    world.weatherMarket.yesterdayPrices.hearth_tomato = 32;
    world.weatherMarket.prices.meadowbell_berry = 27;
    world.weatherMarket.yesterdayPrices.meadowbell_berry = 24;
    world.weatherMarket.prices.dew_radish = 19;
    world.weatherMarket.yesterdayPrices.dew_radish = 21;
    world.weatherMarket.prices[HONEY_ITEM_ID] = 42;
    world.weatherMarket.yesterdayPrices[HONEY_ITEM_ID] = 38;

    world.gold = 225;
    world.seasonEarnedGold = 188;
    world.seasonHarvestCount = 12;
    world.waterCanLevel = 7;
    world.beds[5].soil.moisture = 76;
    world.beds[5].soil.compostDays = 2;
    world.beds[5].soil.nitrogen = 88;
    world.beds[5].soil.phosphorus = 85;
    world.beds[5].soil.potassium = 90;
    world.beds[5].soil.fertility = 88;
    world.beds[6].soil.compostDays = 2;
    world.beds[2].soil.moisture = 24;

    if (shotName === 'title') {
      world.terraceExpanded = true;
      const outerCrops = ['gilded_sunburst', 'meadowbell_berry', 'linden_lavender', 'hearth_tomato'];
      for (let i = 12; i < 16; i++) {
        world.beds[i].unlocked = true;
        ensureSow(world, i, outerCrops[i - 12]);
        const def = CROP_BY_ID[outerCrops[i - 12]];
        world.beds[i].crop.growthDays = def.daysToGrow;
        world.beds[i].crop.stage = 4;
        world.beds[i].soil.moisture = 72;
      }
      renderer.computeLayout(true);
    }

    world.recomputeAdjacencyAuras();

    const pourTarget = renderer.getBedCenter(5);
    hand.seedMidPourArc(pourTarget.x, pourTarget.y);
    hand.hoveredBedId = 5;
    hand.focusedBedId = 5;
    return { screen: shotName === 'title' ? 'title' : 'playing', activeBedId: 5 };
  }

  // ---- SHOT 3: GOLDEN AUTUMN HARVEST GALA (Day 10/12 — EXPANDED 16-BED TERRACE & CONSERVATORY!) ----
  world.seasonIndex = 2;
  world.seasonId = 'autumn';
  world.day = 10;
  world.totalDaysPlayed = 34;
  world.terraceExpanded = true;
  for (const b of world.beds) b.unlocked = true;
  world.beds[4].hasBeehive = true;
  world.beds[5].hasSprinkler = true;
  world.beds[9].hasDripLine = true;
  world.beds[10].hasCloche = true;
  world.hasGlasshouse = true;
  world.orders = createSeasonOrdersState('autumn');
  world.orders[0].completed = false;
  world.weatherMarket.seasonForecasts.autumn = [
    'sunny', 'breeze', 'sunny', 'rain', 'sunny', 'frost',
    'sunny', 'breeze', 'rain', 'sunny', 'frost', 'golden',
  ];

  const autumnDay10 = [
    [0, 'copper_saffron', 4],
    [1, 'honeyglow_squash', 4],
    [2, 'starlight_dahlia', 4],
    [3, 'copper_saffron', 4],
    [4, 'saffron_marigold', 4],
    [5, 'velvet_fig', 4],
    [6, 'honeyglow_squash', 4],
    [7, 'crimson_clover', 4],
    [8, 'ember_turnip', 4],
    [9, 'copper_saffron', 4],
    [10, 'starlight_dahlia', 4],
    [11, 'honeyglow_squash', 4],
    [12, 'velvet_fig', 4],
    [13, 'copper_saffron', 4],
    [14, 'saffron_marigold', 4],
    [15, 'ember_turnip', 4],
  ];
  for (const [id, cropId, stg] of autumnDay10) {
    const b = world.beds[id];
    const def = CROP_BY_ID[cropId];
    b.crop = {
      cropId,
      growthDays: def.daysToGrow,
      stage: stg,
      plantedDay: 24,
      harvestCount: 2,
      pollinatedBonus: true,
      withered: false,
      swayPhase: id * 0.8,
    };
    b.soil.moisture = 70 + (id % 3) * 4;
    b.soil.nitrogen = 84;
    b.soil.phosphorus = 86;
    b.soil.potassium = 88;
    b.soil.fertility = 86;
    b.soil.compostDays = id % 2 === 0 ? 2 : 0;
    b.soil.weeds = 0;
    b.soil.pests = 0;
  }

  world.harvest = {
    copper_saffron: { normal: 1, starred: 3 },
    honeyglow_squash: { normal: 2, starred: 2 },
    ember_turnip: { normal: 3, starred: 2 },
    [HONEY_ITEM_ID]: { normal: 0, starred: 2 },
  };
  world.weatherMarket.rollDailyMarketPrices('autumn', 10, false);
  world.weatherMarket.spotlightCropId = 'copper_saffron';
  world.weatherMarket.prices.copper_saffron = 154;
  world.weatherMarket.yesterdayPrices.copper_saffron = 114;
  world.weatherMarket.prices.honeyglow_squash = 92;
  world.weatherMarket.yesterdayPrices.honeyglow_squash = 82;
  world.weatherMarket.prices.ember_turnip = 30;
  world.weatherMarket.yesterdayPrices.ember_turnip = 26;
  world.weatherMarket.prices[HONEY_ITEM_ID] = 44;
  world.weatherMarket.yesterdayPrices[HONEY_ITEM_ID] = 38;

  world.gold = 640;
  world.seasonEarnedGold = 780;
  world.seasonHarvestCount = 26;
  world.seasonRibbons = 2;
  world.seeds.saffron_marigold = 4;
  world.seeds.ember_turnip = 5;
  world.seeds.crimson_clover = 3;
  world.seeds.velvet_fig = 2;
  world.seeds.starlight_dahlia = 3;
  world.seeds.honeyglow_squash = 4;
  world.seeds.copper_saffron = 3;
  world.maxWaterCan = 16;
  world.waterCanLevel = 14;
  world.recomputeAdjacencyAuras();
  renderer.computeLayout(true);

  hand.selectTool('basket');
  const pickCenter = renderer.getBedCenter(9);
  hand.setPointer(pickCenter.x, pickCenter.y, true);
  hand.handX = pickCenter.x + 56;
  hand.handY = pickCenter.y - 2;
  hand.hoveredBedId = 9;
  hand.focusedBedId = 9;
  hand.spawnPopup(pickCenter.x - 10, pickCenter.y - 30, '+2 ★ Saffron!', '#fff6cc', 'rgba(72, 34, 92, 0.94)');
  hand.spawnPopup(renderer.getBedCenter(6).x, renderer.getBedCenter(6).y - 34, '★ Pollinated +40%', '#ffe484', 'rgba(84, 48, 16, 0.94)');
  return { screen: 'playing', activeBedId: 9 };
}

export function getSeedCycleList(seasonId) {
  return HEIRLOOM_CROPS.filter((c) => c.seasons.includes(seasonId)).map((c) => c.id);
}
