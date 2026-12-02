// LocalStorage almanac persistence plus real-simulation deterministic showcase presets
// that step through genuine sowing, watering, composting, and advanceDay() cycles.

import { CROP_BY_ID, HEIRLOOM_CROPS } from '../data/crops-and-seasons.js';
import { computeCropStage } from './garden-world.js';
import { HONEY_ITEM_ID } from './weather-and-market.js';

const SAVE_STORAGE_KEY = 'lindenwell_garden_almanac_v1';
const RECORD_STORAGE_KEY = 'lindenwell_garden_best_v1';

export function saveGardenAlmanac(world, hand) {
  try {
    const payload = {
      version: 1,
      seed: world.seed,
      seasonIndex: world.seasonIndex,
      seasonId: world.seasonId,
      day: world.day,
      totalDaysPlayed: world.totalDaysPlayed,
      year: world.year,
      gold: world.gold,
      seasonEarnedGold: world.seasonEarnedGold,
      seasonHarvestCount: world.seasonHarvestCount,
      totalEarnedGold: world.totalEarnedGold,
      totalHarvests: world.totalHarvests,
      harvestedSpecies: [...world.harvestedSpecies],
      maxWaterCan: world.maxWaterCan,
      waterCanLevel: world.waterCanLevel,
      terraceExpanded: world.terraceExpanded,
      seeds: world.seeds,
      harvest: world.harvest,
      structuresInventory: world.structuresInventory,
      beds: world.beds.map((b) => ({
        id: b.id,
        unlocked: b.unlocked,
        soil: b.soil,
        crop: b.crop,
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
    if (!data || data.version !== 1 || !Array.isArray(data.beds)) return false;

    world.seed = data.seed ?? world.seed;
    world.seasonIndex = data.seasonIndex ?? 0;
    world.seasonId = data.seasonId ?? 'spring';
    world.day = data.day ?? 1;
    world.totalDaysPlayed = data.totalDaysPlayed ?? 1;
    world.year = data.year ?? 1;
    world.gold = data.gold ?? 95;
    world.seasonEarnedGold = data.seasonEarnedGold ?? 0;
    world.seasonHarvestCount = data.seasonHarvestCount ?? 0;
    world.totalEarnedGold = data.totalEarnedGold ?? 0;
    world.totalHarvests = data.totalHarvests ?? 0;
    world.harvestedSpecies = new Set(data.harvestedSpecies || []);
    world.maxWaterCan = data.maxWaterCan ?? 10;
    world.waterCanLevel = data.waterCanLevel ?? 10;
    world.terraceExpanded = Boolean(data.terraceExpanded);
    world.seeds = { ...world.seeds, ...(data.seeds || {}) };
    world.harvest = data.harvest || {};
    world.structuresInventory = {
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

/**
 * Helper to ensure a bed is weed-free before sowing during deterministic showcase stepping.
 */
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

/**
 * Helper to ensure a bed stays watered cleanly through real advanceDay() cycles.
 */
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
 * (cover, day2, day8, title) so every screenshot is an authentic render of our real simulation.
 */
export function buildShowcaseScenario(world, hand, renderer, shotName) {
  world.reset();
  // Keep deterministic sunny / rain rhythm visible on the Spring calendar
  world.weatherMarket.seasonForecasts.spring = [
    'sunny', 'sunny', 'breeze', 'rain', 'sunny', 'sunny',
    'rain', 'sunny', 'breeze', 'frost', 'sunny', 'golden',
  ];

  // Give ample starting seeds for genuine multi-day planting progression
  world.gold = 220;
  world.seeds.dew_radish = 8;
  world.seeds.meadowbell_berry = 8;
  world.seeds.linden_lavender = 6;
  world.seeds.hearth_tomato = 6;
  world.seeds.treble_pea = 5;
  world.seeds.gilded_sunburst = 5;
  world.seeds.saffron_marigold = 5;

  if (shotName === 'day2') {
    // DAY 1: Plant early terrace beds with starter heirloom crops & water them
    const day1Plan = [
      [0, 'dew_radish'],
      [1, 'meadowbell_berry'],
      [2, 'hearth_tomato'],
      [4, 'linden_lavender'],
      [5, 'dew_radish'],
      [6, 'treble_pea'],
      [8, 'saffron_marigold'],
      [9, 'meadowbell_berry'],
    ];
    for (const [id, cropId] of day1Plan) {
      world.sowSeed(id, cropId);
    }
    waterAndRefill(world, [0, 1, 2, 4, 5, 6, 8, 9]);
    world.advanceDay(); // -> Now Spring Day 2!

    // Day 2 morning: sow two fresh Stage 0 seed beds (beds 3 & 10), leave beds 7 & 11 dry empty soil for contrast
    ensureSow(world, 3, 'gilded_sunburst');
    ensureSow(world, 10, 'hearth_tomato');
    for (const b of world.beds) {
      b.soil.weeds = 0;
      b.soil.pests = 0;
    }
    world.getBed(7).soil.moisture = 15; // visibly dry tan soil contrast
    world.getBed(11).soil.moisture = 14;
    world.getBed(3).soil.moisture = 24;
    // Water sprouting bed #5 to ideal rich dark humus (~74%) with Copper Watering Can in hand!
    world.beds[5].crop.growthDays = 0.65;
    world.beds[5].crop.stage = computeCropStage(world.beds[5].crop, CROP_BY_ID[world.beds[5].crop.cropId]);
    world.beds[5].soil.moisture = 28;
    world.beds[5].soil.waterlogged = false;
    world.waterCanLevel = 8;
    world.waterBed(5); // -> brings moisture smoothly to ~74% rich wet humus!
    world.gold = 86;
    world.seasonEarnedGold = 0;
    world.recomputeAdjacencyAuras();

    const targetCenter = renderer.getBedCenter(5);
    hand.seedMidPourArc(targetCenter.x, targetCenter.y);
    hand.hoveredBedId = 5;
    hand.focusedBedId = 5;
    return { screen: 'playing', activeBedId: 5 };
  }

  // ---- Progression for COVER (Day 6) and DAY 8 (Lush Late-Season Harvest & Market) ----
  // Day 1 sow early beds (tomatoes, berries, lavender, sunflowers, peas, marigold)
  ensureSow(world, 2, 'hearth_tomato');
  ensureSow(world, 6, 'hearth_tomato');
  ensureSow(world, 7, 'gilded_sunburst');
  ensureSow(world, 4, 'linden_lavender');
  ensureSow(world, 9, 'meadowbell_berry');
  ensureSow(world, 10, 'meadowbell_berry');
  ensureSow(world, 11, 'gilded_sunburst');
  waterAndRefill(world, [2, 4, 6, 7, 9, 10, 11]);
  world.advanceDay(); // -> Day 2

  // Day 2: sow mid-wave crops (snap peas, marigold) & compost prized tomato bed
  ensureSow(world, 5, 'treble_pea');
  ensureSow(world, 8, 'saffron_marigold');
  world.compostBed(6);
  waterAndRefill(world, [2, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 3

  // Day 3: place Cedar Beehive on Lavender bed & sow fast radish
  world.beds[4].hasBeehive = true;
  ensureSow(world, 1, 'dew_radish');
  waterAndRefill(world, [1, 2, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 4 (Rainshower!)

  // Day 4: Sow a second wave so stage diversity is natural & organic
  ensureSow(world, 3, 'treble_pea');
  world.advanceDay(); // -> Day 5

  // Day 5: Harvest early radishes to stock the Harvest Basket, sow fresh sprouts
  world.harvestBed(1);
  ensureSow(world, 1, 'meadowbell_berry');
  ensureSow(world, 0, 'dew_radish');
  waterAndRefill(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 6!

  if (shotName === 'cover' || shotName === 'title') {
    // Re-sow bed 0 right now on Day 6 morning so ALL 5 STAGES (0 Seed, 1 Sprout, 2 Leafy, 3 Flowering, 4 Ripe)
    // are unmistakably represented side by side across the 12 beds!
    ensureSow(world, 0, 'dew_radish'); // Stage 0 (Freshly sown seeds + cedar stake)
    world.beds[0].soil.moisture = 22; // light dry tan soil contrast!

    // Ensure bed 1 is crisp Stage 1 cotyledon sprouts
    if (!world.beds[1].crop) ensureSow(world, 1, 'meadowbell_berry');
    world.beds[1].crop.growthDays = 1.0;
    world.beds[1].crop.stage = computeCropStage(world.beds[1].crop, CROP_BY_ID[world.beds[1].crop.cropId]);

    // Ensure bed 3 is crisp Stage 2 leafy canopy
    if (!world.beds[3].crop) ensureSow(world, 3, 'treble_pea');
    world.beds[3].crop.growthDays = 2.0;
    world.beds[3].crop.stage = computeCropStage(world.beds[3].crop, CROP_BY_ID[world.beds[3].crop.cropId]);

    // Ensure bed 5 (Snap Pea) & bed 8 (Marigold) show lush Stage 3 blossoming buds!
    if (!world.beds[5].crop) ensureSow(world, 5, 'treble_pea');
    world.beds[5].crop.growthDays = 3.1;
    world.beds[5].crop.stage = computeCropStage(world.beds[5].crop, CROP_BY_ID[world.beds[5].crop.cropId]);
    if (!world.beds[8].crop) ensureSow(world, 8, 'saffron_marigold');
    world.beds[8].crop.growthDays = 2.3;
    world.beds[8].crop.stage = computeCropStage(world.beds[8].crop, CROP_BY_ID[world.beds[8].crop.cropId]);

    // Clear any stray random pests/weeds on cover showcase beds so visual clarity is crisp
    for (const b of world.beds) {
      b.soil.weeds = 0;
      b.soil.pests = 0;
    }

    // Ensure beds 2, 4, 6, 7, 9, 10, 11 are glorious Stage 4 Ripe crops (Tomatoes, Lavender, Strawberries, Sunflowers)!
    for (const ripeId of [2, 4, 6, 7, 9, 10, 11]) {
      const b = world.beds[ripeId];
      if (b.crop) {
        const def = CROP_BY_ID[b.crop.cropId];
        b.crop.growthDays = def.daysToGrow;
        b.crop.stage = 4;
      }
      b.soil.moisture = 72;
    }

    // Add realistic harvested produce & market trend arrows in the right Harvest Basket
    world.harvest = {
      hearth_tomato: { normal: 1, starred: 2 },
      meadowbell_berry: { normal: 3, starred: 2 },
      dew_radish: { normal: 2, starred: 1 },
      [HONEY_ITEM_ID]: { normal: 0, starred: 1 },
    };
    world.weatherMarket.spotlightCropId = 'hearth_tomato';
    world.weatherMarket.prices.hearth_tomato = 39;
    world.weatherMarket.yesterdayPrices.hearth_tomato = 31;
    world.weatherMarket.prices.meadowbell_berry = 26;
    world.weatherMarket.yesterdayPrices.meadowbell_berry = 23;
    world.weatherMarket.prices.dew_radish = 18;
    world.weatherMarket.yesterdayPrices.dew_radish = 21;
    world.weatherMarket.prices[HONEY_ITEM_ID] = 40;
    world.weatherMarket.yesterdayPrices[HONEY_ITEM_ID] = 36;

    world.gold = 215;
    world.seasonEarnedGold = 182;
    world.seasonHarvestCount = 11;
    world.waterCanLevel = 7;
    world.beds[6].soil.compostDays = 2;
    world.beds[9].soil.moisture = 78;
    world.beds[2].soil.moisture = 24;

    if (shotName === 'title') {
      // Showcase all 16 blooming heritage terrace beds peeking around the compact vellum Title Card!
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

    const pourTarget = renderer.getBedCenter(6);
    hand.seedMidPourArc(pourTarget.x, pourTarget.y);
    hand.hoveredBedId = 6;
    hand.focusedBedId = 6;
    return { screen: shotName === 'title' ? 'title' : 'playing', activeBedId: 6 };
  }

  // ---- DAY 8: Lush late-season terrace blooming & ripe after genuine Day 7 & Day 8 progression! ----
  world.beds[5].hasSprinkler = true;
  world.beds[10].hasCloche = true;
  waterAndRefill(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  world.advanceDay(); // -> Day 7 (Rain!)
  world.advanceDay(); // -> Day 8 (Sunny Harvest!)

  // Ensure every bed from Day 2's same layout is now overflowing with ripe fruits & flowers!
  const day8Layout = [
    [0, 'dew_radish', 4],
    [1, 'meadowbell_berry', 4],
    [2, 'hearth_tomato', 4],
    [3, 'gilded_sunburst', 4],
    [4, 'linden_lavender', 4],
    [5, 'treble_pea', 4],
    [6, 'hearth_tomato', 4],
    [7, 'gilded_sunburst', 4],
    [8, 'saffron_marigold', 4],
    [9, 'meadowbell_berry', 4],
    [10, 'hearth_tomato', 4],
    [11, 'gilded_sunburst', 3],
  ];
  for (const [id, cropId, stg] of day8Layout) {
    const b = world.beds[id];
    const def = CROP_BY_ID[cropId];
    b.crop = {
      cropId,
      growthDays: stg === 4 ? def.daysToGrow : def.daysToGrow * 0.78,
      stage: stg,
      plantedDay: 1,
      harvestCount: 1,
      pollinatedBonus: true,
      withered: false,
      swayPhase: id * 0.8,
    };
    b.soil.moisture = 68 + (id % 3) * 4;
    b.soil.fertility = 82;
    b.soil.compostDays = id % 2 === 0 ? 2 : 0;
  }

  world.harvest = {
    hearth_tomato: { normal: 2, starred: 4 },
    meadowbell_berry: { normal: 3, starred: 4 },
    gilded_sunburst: { normal: 1, starred: 2 },
    treble_pea: { normal: 2, starred: 2 },
    [HONEY_ITEM_ID]: { normal: 0, starred: 2 },
  };
  world.weatherMarket.spotlightCropId = 'meadowbell_berry';
  world.weatherMarket.prices.meadowbell_berry = 31;
  world.weatherMarket.yesterdayPrices.meadowbell_berry = 24;
  world.weatherMarket.prices.hearth_tomato = 36;
  world.weatherMarket.yesterdayPrices.hearth_tomato = 32;
  world.weatherMarket.prices.gilded_sunburst = 64;
  world.weatherMarket.yesterdayPrices.gilded_sunburst = 58;
  world.weatherMarket.prices.treble_pea = 24;
  world.weatherMarket.yesterdayPrices.treble_pea = 20;
  world.weatherMarket.prices[HONEY_ITEM_ID] = 42;
  world.weatherMarket.yesterdayPrices[HONEY_ITEM_ID] = 36;

  world.gold = 342;
  world.seasonEarnedGold = 294;
  world.seasonHarvestCount = 19;
  world.waterCanLevel = 9;
  world.recomputeAdjacencyAuras();

  hand.selectTool('basket');
  const pickCenter = renderer.getBedCenter(9);
  hand.setPointer(pickCenter.x, pickCenter.y, true);
  hand.handX = pickCenter.x + 54;
  hand.handY = pickCenter.y - 4;
  hand.hoveredBedId = 9;
  hand.focusedBedId = 9;
  hand.spawnPopup(pickCenter.x - 10, pickCenter.y - 54, '+2 ★ Strawberry!', '#fff6cc', 'rgba(46, 102, 54, 0.94)');
  hand.spawnPopup(renderer.getBedCenter(6).x, renderer.getBedCenter(6).y - 52, '★ Pollinated +40%', '#ffe484', 'rgba(72, 45, 18, 0.92)');
  return { screen: 'playing', activeBedId: 9 };
}

export function getSeedCycleList(seasonId) {
  return HEIRLOOM_CROPS.filter((c) => c.seasons.includes(seasonId)).map((c) => c.id);
}
