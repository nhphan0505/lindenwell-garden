// Living soil simulation: moisture, fertility, compost carry-over between days, root-rot, weeds, and pests.

export const SOIL_THRESHOLDS = {
  DRY_CRACKED: 18,
  IDEAL_MIN: 30,
  IDEAL_MAX: 84,
  WATERLOGGED: 91,
  FERTILE_RICH: 74,
  FERTILE_DEPLETED: 34,
};

export const COMPOST_COST_GOLD = 5;

export function createSoilBedState(overrides = {}) {
  return {
    tilled: overrides.tilled ?? true,
    moisture: clampSoil(overrides.moisture ?? 38, 0, 100),
    fertility: clampSoil(overrides.fertility ?? 78, 0, 100),
    compostDays: overrides.compostDays ?? 0,
    weeds: overrides.weeds ?? 0,
    pests: overrides.pests ?? 0,
    waterlogged: overrides.waterlogged ?? false,
    dryStreak: overrides.dryStreak ?? 0,
    frostChilled: overrides.frostChilled ?? false,
    lastWateredPulse: 0,
    lastCompostPulse: 0,
  };
}

export function clampSoil(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Classifies bed soil appearance for rendering distinct dry / damp / moist / compost / waterlogged visuals.
 */
export function classifySoilVisualState(soil) {
  if (!soil.tilled) return 'untilled';
  if (soil.waterlogged || soil.moisture >= SOIL_THRESHOLDS.WATERLOGGED) return 'waterlogged';
  if (soil.moisture >= 58) return soil.compostDays > 0 ? 'compost_moist' : 'moist_rich';
  if (soil.moisture >= SOIL_THRESHOLDS.IDEAL_MIN) return soil.compostDays > 0 ? 'compost_damp' : 'damp';
  if (soil.moisture <= SOIL_THRESHOLDS.DRY_CRACKED) return 'dry_cracked';
  return 'dry';
}

/**
 * Applies a pour from the copper watering can onto a bed.
 * Returns status describing ideal hydration vs overwatering warning.
 */
export function applyWateringToSoil(soil, pourAmount = 46) {
  const prev = soil.moisture;
  const next = clampSoil(prev + pourAmount, 0, 100);
  soil.moisture = next;
  soil.dryStreak = 0;
  soil.frostChilled = false;
  soil.lastWateredPulse = 1.0;

  if (prev >= 78 && next >= SOIL_THRESHOLDS.WATERLOGGED) {
    soil.waterlogged = true;
    return { ok: true, state: 'waterlogged', delta: Math.round(next - prev) };
  }
  soil.waterlogged = next >= SOIL_THRESHOLDS.WATERLOGGED;
  return {
    ok: true,
    state: soil.waterlogged ? 'waterlogged' : 'hydrated',
    delta: Math.round(next - prev),
  };
}

/**
 * Applies organic compost scoop: restores fertility (+38), clears dry cracks, and adds 3-day moisture mulch.
 */
export function applyCompostToSoil(soil) {
  const prevFert = soil.fertility;
  soil.fertility = clampSoil(soil.fertility + 38, 0, 100);
  soil.compostDays = Math.min(4, soil.compostDays + 3);
  soil.tilled = true;
  soil.weeds = Math.max(0, soil.weeds - 0.5);
  soil.lastCompostPulse = 1.0;
  return {
    ok: true,
    fertilityGain: Math.round(soil.fertility - prevFert),
    compostDays: soil.compostDays,
  };
}

/**
 * Uses the trowel to till soil or uproot encroaching weeds.
 */
export function applyTrowelToSoil(soil) {
  if (soil.weeds > 0.05) {
    soil.weeds = 0;
    soil.tilled = true;
    soil.fertility = clampSoil(soil.fertility + 4, 0, 100);
    return { ok: true, action: 'weeded' };
  }
  if (!soil.tilled) {
    soil.tilled = true;
    soil.moisture = Math.max(soil.moisture, 22);
    return { ok: true, action: 'tilled' };
  }
  if (soil.waterlogged) {
    soil.moisture = Math.max(58, soil.moisture - 24);
    soil.waterlogged = false;
    return { ok: true, action: 'aerated' };
  }
  return { ok: false, action: 'already_ready' };
}

/**
 * Uses pruning shears to remove garden pests or trim damaged leaves.
 */
export function applyShearsToSoil(soil) {
  if (soil.pests > 0.05) {
    soil.pests = 0;
    return { ok: true, action: 'cleared_pests' };
  }
  if (soil.weeds > 0.05) {
    soil.weeds = 0;
    return { ok: true, action: 'trimmed_weeds' };
  }
  return { ok: false, action: 'nothing_to_trim' };
}

/**
 * Calculates how fast a crop grows overnight given soil moisture, fertility, weather, and hazards.
 */
export function computeOvernightGrowthFactor(soil, cropDef, weatherDef, options = {}) {
  const { hasCloche = false, isInSeason = true } = options;
  let factor = weatherDef.growthMult;
  let stalledReason = null;

  if (!isInSeason && !hasCloche) {
    return { factor: 0.25, stalledReason: 'off_season' };
  }

  if (weatherDef.frostRisk && !cropDef.frostHardy && !hasCloche) {
    soil.frostChilled = true;
    return { factor: 0.15, stalledReason: 'frost' };
  }
  soil.frostChilled = false;

  if (soil.moisture < cropDef.waterNeed * 0.72) {
    return { factor: 0.12, stalledReason: 'dry' };
  }

  if (soil.waterlogged || soil.moisture >= SOIL_THRESHOLDS.WATERLOGGED) {
    factor *= 0.52;
    stalledReason = 'waterlogged';
  }

  if (soil.fertility >= SOIL_THRESHOLDS.FERTILE_RICH) {
    factor *= 1.18;
  } else if (soil.fertility <= SOIL_THRESHOLDS.FERTILE_DEPLETED) {
    factor *= 0.76;
  }

  if (soil.compostDays > 0) {
    factor *= 1.12;
  }

  if (hasCloche) {
    factor *= 1.25;
  }

  if (soil.pests > 0.4) {
    factor *= 0.65;
  }

  if (soil.weeds > 0.5) {
    factor *= 0.78;
  }

  return { factor, stalledReason };
}

/**
 * Carries moisture, fertility, compost, drainage, weeds, and pests overnight into the next morning.
 */
export function carrySoilToNextDay(soil, context) {
  const {
    weatherDef,
    hasCrop = false,
    hasSprinkler = false,
    hasCloche = false,
    pestProtected = false,
    rng = Math.random,
  } = context;

  const summary = {
    sprinklerWatered: false,
    rainWatered: false,
    driedOut: false,
    drainedRot: false,
    weedSpawned: false,
    pestSpawned: false,
  };

  // Natural drainage relieves yesterday's waterlogging overnight
  if (soil.waterlogged && weatherDef.id !== 'rain') {
    soil.moisture = Math.max(54, soil.moisture - 22);
    if (soil.moisture < SOIL_THRESHOLDS.WATERLOGGED) {
      soil.waterlogged = false;
      summary.drainedRot = true;
    }
  }

  // Apply weather evaporation or rainfall carry-over
  let moistureShift = weatherDef.moistureDelta;
  if (moistureShift < 0) {
    // Compost mulch and glass cloche conserve precious soil moisture across days
    if (soil.compostDays > 0) moistureShift *= 0.68;
    if (hasCloche) moistureShift *= 0.72;
    if (!hasCrop) moistureShift *= 0.78;
    soil.moisture = clampSoil(soil.moisture + moistureShift, 4, 100);
  } else {
    // Rainshower hydrates naturally up to healthy rich humus (84%) without drowning cedar beds
    const target = Math.min(84, soil.moisture + moistureShift);
    if (target > soil.moisture + 2) {
      soil.moisture = target;
      summary.rainWatered = true;
    }
  }

  // Copper sprinkler dawn misting keeps soil right in the ideal moist sweet spot
  if (hasSprinkler) {
    if (soil.moisture < 74) {
      soil.moisture = Math.min(78, soil.moisture + 48);
      summary.sprinklerWatered = true;
    }
    soil.dryStreak = 0;
  }

  soil.waterlogged = soil.moisture >= SOIL_THRESHOLDS.WATERLOGGED;

  if (soil.moisture < SOIL_THRESHOLDS.DRY_CRACKED) {
    soil.dryStreak += 1;
    summary.driedOut = true;
  } else {
    soil.dryStreak = 0;
  }

  // Compost slowly feeds organic richness into the soil over several days
  if (soil.compostDays > 0) {
    soil.fertility = clampSoil(soil.fertility + 5, 0, 100);
    soil.compostDays = Math.max(0, soil.compostDays - 1);
  } else if (!hasCrop && soil.tilled) {
    // Resting fallow soil gently recovers a bit of fertility overnight
    soil.fertility = clampSoil(soil.fertility + 4, 0, 100);
  }

  // Occasional weed sprouting on bare beds or pests on lush unprotected beds
  if (!hasCrop && soil.tilled && soil.weeds < 0.1 && rng() < 0.08) {
    soil.weeds = 0.85;
    summary.weedSpawned = true;
  }
  if (hasCrop && !pestProtected && !hasCloche && soil.pests < 0.1 && rng() < 0.065) {
    soil.pests = 0.85;
    summary.pestSpawned = true;
  }

  return summary;
}

/**
 * Depletes a realistic amount of soil fertility upon harvesting a mature crop.
 */
export function depleteSoilAfterHarvest(soil, fertilityDraw = 14) {
  const shielded = soil.compostDays > 0 ? Math.round(fertilityDraw * 0.55) : fertilityDraw;
  soil.fertility = clampSoil(soil.fertility - shielded, 12, 100);
}
