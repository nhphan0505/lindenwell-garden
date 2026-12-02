// Living N-P-K soil simulation: moisture, Nitrogen-Phosphorus-Potassium fertility, crop rotation,
// compost mulch carry-over between days, root-rot drainage, frost chill, weeds, and pests.

export const SOIL_THRESHOLDS = {
  DRY_CRACKED: 18,
  IDEAL_MIN: 30,
  IDEAL_MAX: 84,
  WATERLOGGED: 91,
  FERTILE_RICH: 74,
  FERTILE_DEPLETED: 36,
};

export const COMPOST_COST_GOLD = 5;

export function clampSoil(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function computeOverallFertility(soil) {
  const n = soil.nitrogen ?? 78;
  const p = soil.phosphorus ?? 78;
  const k = soil.potassium ?? 78;
  return Math.round((n + p + k) / 3);
}

export function createSoilBedState(overrides = {}) {
  const baseFert = overrides.fertility ?? 80;
  const nitrogen = clampSoil(overrides.nitrogen ?? baseFert, 0, 100);
  const phosphorus = clampSoil(overrides.phosphorus ?? baseFert, 0, 100);
  const potassium = clampSoil(overrides.potassium ?? baseFert, 0, 100);

  return {
    tilled: overrides.tilled ?? true,
    moisture: clampSoil(overrides.moisture ?? 38, 0, 100),
    nitrogen,
    phosphorus,
    potassium,
    fertility: Math.round((nitrogen + phosphorus + potassium) / 3),
    lastCropCategory: overrides.lastCropCategory ?? null,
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

/**
 * Classifies bed soil appearance for distinct dry / damp / moist / compost / waterlogged visuals.
 */
export function classifySoilVisualState(soil) {
  if (!soil.tilled) return 'untilled';
  if (soil.waterlogged || soil.moisture >= SOIL_THRESHOLDS.WATERLOGGED) return 'waterlogged';
  if (soil.moisture >= 56) return soil.compostDays > 0 ? 'compost_moist' : 'moist_rich';
  if (soil.moisture >= SOIL_THRESHOLDS.IDEAL_MIN) return soil.compostDays > 0 ? 'compost_damp' : 'damp';
  if (soil.moisture <= SOIL_THRESHOLDS.DRY_CRACKED) return 'dry_cracked';
  return 'dry';
}

/**
 * Evaluates crop rotation bonus: rotating plant families rewards living soil biology (+16% speed).
 */
export function evaluateCropRotation(soil, cropDef) {
  if (!soil.lastCropCategory || !cropDef) {
    return { status: 'fresh', growthMult: 1.0, starBonus: 0 };
  }
  if (cropDef.nitrogenFixer) {
    return { status: 'restorative', growthMult: 1.12, starBonus: 0.08 };
  }
  if (soil.lastCropCategory !== cropDef.category) {
    return { status: 'rotated', growthMult: 1.16, starBonus: 0.12 };
  }
  return { status: 'repeat', growthMult: 0.9, starBonus: -0.05 };
}

/**
 * Applies a pour from the hammered-copper watering can onto a bed.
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
 * Applies organic N-P-K compost scoop: restores N/P/K (+34 each), clears dry cracks, and adds 3-day mulch.
 */
export function applyCompostToSoil(soil) {
  const prevFert = computeOverallFertility(soil);
  soil.nitrogen = clampSoil((soil.nitrogen ?? prevFert) + 34, 0, 100);
  soil.phosphorus = clampSoil((soil.phosphorus ?? prevFert) + 34, 0, 100);
  soil.potassium = clampSoil((soil.potassium ?? prevFert) + 34, 0, 100);
  soil.fertility = computeOverallFertility(soil);
  soil.compostDays = Math.min(4, soil.compostDays + 3);
  soil.tilled = true;
  soil.weeds = Math.max(0, soil.weeds - 0.5);
  soil.lastCompostPulse = 1.0;
  return {
    ok: true,
    fertilityGain: Math.max(0, Math.round(soil.fertility - prevFert)),
    compostDays: soil.compostDays,
  };
}

/**
 * Uses the trowel to till soil, aerate waterlogged loam, or uproot encroaching weeds.
 */
export function applyTrowelToSoil(soil) {
  if (soil.weeds > 0.05) {
    soil.weeds = 0;
    soil.tilled = true;
    soil.nitrogen = clampSoil((soil.nitrogen ?? 75) + 4, 0, 100);
    soil.fertility = computeOverallFertility(soil);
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
 * Uses pruning shears to remove garden pests or trim weeds.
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
 * Calculates overnight crop growth rate from soil moisture, N-P-K chemistry, rotation, weather & shelters.
 */
export function computeOvernightGrowthFactor(soil, cropDef, weatherDef, options = {}) {
  const { hasCloche = false, hasGlasshouse = false, isInSeason = true } = options;
  const sheltered = hasCloche || hasGlasshouse;
  let factor = weatherDef.growthMult;
  let stalledReason = null;

  if (!isInSeason && !sheltered) {
    return { factor: 0.22, stalledReason: 'off_season' };
  }

  if (weatherDef.frostRisk && !cropDef.frostHardy && !sheltered) {
    soil.frostChilled = true;
    return { factor: 0.16, stalledReason: 'frost' };
  }
  soil.frostChilled = false;

  if (soil.moisture < cropDef.waterNeed * 0.72) {
    return { factor: 0.12, stalledReason: 'dry' };
  }

  if (soil.waterlogged || soil.moisture >= SOIL_THRESHOLDS.WATERLOGGED) {
    factor *= 0.54;
    stalledReason = 'waterlogged';
  }

  const fertility = computeOverallFertility(soil);
  soil.fertility = fertility;
  if (fertility >= SOIL_THRESHOLDS.FERTILE_RICH) {
    factor *= 1.18;
  } else if (fertility <= SOIL_THRESHOLDS.FERTILE_DEPLETED) {
    factor *= 0.76;
  }

  // Crop rotation synergy rewards alternating roots, legumes, vines & blooms
  const rot = evaluateCropRotation(soil, cropDef);
  factor *= rot.growthMult;

  if (soil.compostDays > 0) {
    factor *= 1.12;
  }

  if (hasCloche) {
    factor *= 1.25;
  } else if (hasGlasshouse) {
    factor *= 1.2;
  }

  if (soil.pests > 0.4) {
    factor *= 0.65;
  }

  if (soil.weeds > 0.5) {
    factor *= 0.78;
  }

  return { factor, stalledReason, rotationStatus: rot.status };
}

/**
 * Carries moisture, N-P-K nutrients, compost mulch, drip irrigation, drainage, weeds & pests overnight.
 */
export function carrySoilToNextDay(soil, context) {
  const {
    weatherDef,
    hasCrop = false,
    hasSprinkler = false,
    hasDripLine = false,
    hasCloche = false,
    hasGlasshouse = false,
    pestProtected = false,
    rng = Math.random,
  } = context;

  const summary = {
    sprinklerWatered: false,
    dripWatered: false,
    rainWatered: false,
    driedOut: false,
    drainedRot: false,
    weedSpawned: false,
    pestSpawned: false,
  };

  if (soil.waterlogged && weatherDef.id !== 'rain') {
    soil.moisture = Math.max(54, soil.moisture - 22);
    if (soil.moisture < SOIL_THRESHOLDS.WATERLOGGED) {
      soil.waterlogged = false;
      summary.drainedRot = true;
    }
  }

  let moistureShift = weatherDef.moistureDelta;
  if (moistureShift < 0) {
    if (soil.compostDays > 0) moistureShift *= 0.68;
    if (hasCloche || hasGlasshouse) moistureShift *= 0.72;
    if (!hasCrop) moistureShift *= 0.78;
    soil.moisture = clampSoil(soil.moisture + moistureShift, 4, 100);
  } else {
    const target = Math.min(84, soil.moisture + moistureShift);
    if (target > soil.moisture + 2) {
      soil.moisture = target;
      summary.rainWatered = true;
    }
  }

  // Root-level Drip Irrigation Line maintains ideal 68% moisture with zero waterlogging risk
  if (hasDripLine) {
    if (soil.moisture < 68) {
      soil.moisture = 68;
      summary.dripWatered = true;
    }
    soil.dryStreak = 0;
  }

  // Copper Sprinkler misting hydrates bed and neighbors cleanly
  if (hasSprinkler) {
    if (soil.moisture < 74) {
      soil.moisture = Math.min(78, soil.moisture + 46);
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

  // Compost slowly feeds balanced N-P-K nutrients into living soil across multiple mornings
  if (soil.compostDays > 0) {
    soil.nitrogen = clampSoil((soil.nitrogen ?? 75) + 5, 0, 100);
    soil.phosphorus = clampSoil((soil.phosphorus ?? 75) + 5, 0, 100);
    soil.potassium = clampSoil((soil.potassium ?? 75) + 5, 0, 100);
    soil.compostDays = Math.max(0, soil.compostDays - 1);
  } else if (!hasCrop && soil.tilled) {
    // Resting fallow soil gently restores N-P-K overnight
    soil.nitrogen = clampSoil((soil.nitrogen ?? 75) + 4, 0, 100);
    soil.phosphorus = clampSoil((soil.phosphorus ?? 75) + 3, 0, 100);
    soil.potassium = clampSoil((soil.potassium ?? 75) + 4, 0, 100);
  }
  soil.fertility = computeOverallFertility(soil);

  // Occasional weeds on bare soil or pests on lush unprotected beds (reduced in frost/snow)
  const coldGuard = weatherDef.frostRisk ? 0.3 : 1.0;
  if (!hasCrop && soil.tilled && soil.weeds < 0.1 && rng() < 0.075 * coldGuard) {
    soil.weeds = 0.85;
    summary.weedSpawned = true;
  }
  if (hasCrop && !pestProtected && !hasCloche && !hasGlasshouse && soil.pests < 0.1 && rng() < 0.06 * coldGuard) {
    soil.pests = 0.85;
    summary.pestSpawned = true;
  }

  return summary;
}

/**
 * Updates N-P-K soil chemistry upon harvesting a crop (legumes/clover enrich Nitrogen!).
 */
export function depleteSoilAfterHarvest(soil, cropDef) {
  const draw = cropDef?.npkDraw || { n: 12, p: 12, k: 12 };
  const shield = soil.compostDays > 0 ? 0.55 : 1.0;

  const applyChannel = (current, delta) => {
    // Negative delta means the crop fixes/restores that nutrient (e.g., Snap Pea, Crimson Clover)
    const adj = delta < 0 ? delta : Math.round(delta * shield);
    return clampSoil(current - adj, 12, 100);
  };

  soil.nitrogen = applyChannel(soil.nitrogen ?? soil.fertility ?? 78, draw.n);
  soil.phosphorus = applyChannel(soil.phosphorus ?? soil.fertility ?? 78, draw.p);
  soil.potassium = applyChannel(soil.potassium ?? soil.fertility ?? 78, draw.k);
  soil.fertility = computeOverallFertility(soil);
  if (cropDef?.category) {
    soil.lastCropCategory = cropDef.category;
  }
}
