// Seeded weather forecasting across full 12-day seasons and dynamic daily farmers' market pricing.

import {
  CROP_BY_ID,
  DAYS_PER_SEASON,
  HEIRLOOM_CROPS,
  SEASONS,
  WEATHER_TYPES,
  getCropsForSeason,
} from '../data/crops-and-seasons.js';

export const HONEY_ITEM_ID = 'golden_honey';

export const MARKET_EXTRA_ITEMS = {
  [HONEY_ITEM_ID]: {
    id: HONEY_ITEM_ID,
    name: 'Linden Honey',
    shortName: 'Honey Jar',
    basePrice: 36,
    accentColor: '#e6a026',
    secondaryColor: '#fff0be',
    blurb: 'Warm amber wildflower honey harvested from your Cedar Beehive.',
  },
};

export function createSeededRng(seed = 20261202) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class WeatherAndMarketEngine {
  constructor(seed = 20261202) {
    this.seed = seed >>> 0;
    this.rng = createSeededRng(this.seed);
    this.seasonForecasts = {};
    this.prices = {};
    this.yesterdayPrices = {};
    this.supplyPressure = {};
    this.spotlightCropId = 'dew_radish';
    this.spotlightBonusPct = 35;

    this.generateSeasonForecast('spring');
    this.initializePrices('spring');
  }

  /**
   * Builds a complete 12-day weather forecast schedule for the requested season so players
   * can plan sowing, watering, and Glass Cloche placement ahead of storms or frost.
   */
  generateSeasonForecast(seasonId) {
    const season = SEASONS[seasonId] || SEASONS.spring;
    const weights = season.weatherWeights;
    const entries = Object.entries(weights);
    const totalWeight = entries.reduce((sum, [, w]) => sum + w, 0);
    const days = [];

    for (let day = 1; day <= DAYS_PER_SEASON; day++) {
      // Day 1 always opens on bright welcoming sun so the first sow feels inviting
      if (day === 1) {
        days.push('sunny');
        continue;
      }
      // Guarantee at least one Rainshower by Day 3-4 in Spring so players experience automatic watering
      if (seasonId === 'spring' && day === 4) {
        days.push('rain');
        continue;
      }
      if (seasonId === 'spring' && day === 7) {
        days.push('sunny');
        continue;
      }
      if (seasonId === 'autumn' && day === 6) {
        days.push('frost');
        continue;
      }

      let roll = this.rng() * totalWeight;
      let picked = 'sunny';
      for (const [weatherId, weight] of entries) {
        roll -= weight;
        if (roll <= 0) {
          picked = weatherId;
          break;
        }
      }
      // Avoid 3 consecutive frost days
      if (picked === 'frost' && days.length >= 1 && days[days.length - 1] === 'frost') {
        picked = 'sunny';
      }
      days.push(picked);
    }

    this.seasonForecasts[seasonId] = days;
    return days;
  }

  getWeatherForDay(seasonId, dayNumber) {
    if (!this.seasonForecasts[seasonId]) {
      this.generateSeasonForecast(seasonId);
    }
    const list = this.seasonForecasts[seasonId];
    const index = Math.max(0, Math.min(list.length - 1, dayNumber - 1));
    const weatherId = list[index] || 'sunny';
    return WEATHER_TYPES[weatherId] || WEATHER_TYPES.sunny;
  }

  getTomorrowWeather(seasonId, dayNumber) {
    if (dayNumber < DAYS_PER_SEASON) {
      return this.getWeatherForDay(seasonId, dayNumber + 1);
    }
    const nextSeason = seasonId === 'spring' ? 'summer' : seasonId === 'summer' ? 'autumn' : 'spring';
    return this.getWeatherForDay(nextSeason, 1);
  }

  getSeasonCalendarSummary(seasonId) {
    if (!this.seasonForecasts[seasonId]) {
      this.generateSeasonForecast(seasonId);
    }
    return this.seasonForecasts[seasonId].map((weatherId, idx) => ({
      day: idx + 1,
      weather: WEATHER_TYPES[weatherId] || WEATHER_TYPES.sunny,
    }));
  }

  initializePrices(seasonId) {
    for (const crop of HEIRLOOM_CROPS) {
      this.prices[crop.id] = crop.basePrice;
      this.yesterdayPrices[crop.id] = crop.basePrice;
      this.supplyPressure[crop.id] = 0;
    }
    this.prices[HONEY_ITEM_ID] = MARKET_EXTRA_ITEMS[HONEY_ITEM_ID].basePrice;
    this.yesterdayPrices[HONEY_ITEM_ID] = MARKET_EXTRA_ITEMS[HONEY_ITEM_ID].basePrice;
    this.supplyPressure[HONEY_ITEM_ID] = 0;

    this.pickSpotlightCrop(seasonId, 1);
    this.rollDailyMarketPrices(seasonId, 1, true);
  }

  pickSpotlightCrop(seasonId, dayNumber) {
    const seasonal = getCropsForSeason(seasonId);
    const pool = seasonal.length > 0 ? seasonal : HEIRLOOM_CROPS;
    const index = (dayNumber + Math.floor(this.rng() * pool.length)) % pool.length;
    this.spotlightCropId = pool[index].id;
  }

  recordMarketSale(itemId, quantity) {
    const current = this.supplyPressure[itemId] || 0;
    this.supplyPressure[itemId] = Math.min(0.28, current + quantity * 0.035);
  }

  /**
   * Updates daily crop market prices cleanly based on seasonal demand, gentle drift,
   * yesterday's supply sold, and today's +35% Spotlight Chalkboard crop.
   */
  rollDailyMarketPrices(seasonId, dayNumber, isInitial = false) {
    if (!isInitial) {
      this.pickSpotlightCrop(seasonId, dayNumber);
    }

    const allIds = [...HEIRLOOM_CROPS.map((c) => c.id), HONEY_ITEM_ID];
    for (const itemId of allIds) {
      const def = CROP_BY_ID[itemId] || MARKET_EXTRA_ITEMS[itemId];
      const base = def.basePrice;
      this.yesterdayPrices[itemId] = this.prices[itemId] ?? base;

      const drift = (this.rng() - 0.48) * 0.24;
      const pressure = this.supplyPressure[itemId] || 0;
      let mult = 1.0 + drift - pressure;

      if (itemId === this.spotlightCropId) {
        mult = Math.max(mult, 1.35);
      }

      mult = Math.max(0.78, Math.min(1.45, mult));
      this.prices[itemId] = Math.max(5, Math.round(base * mult));
      this.supplyPressure[itemId] = Math.max(0, pressure * 0.45);
    }
  }

  getPriceInfo(itemId) {
    const def = CROP_BY_ID[itemId] || MARKET_EXTRA_ITEMS[itemId];
    const base = def ? def.basePrice : 15;
    const price = this.prices[itemId] ?? base;
    const prev = this.yesterdayPrices[itemId] ?? base;
    const delta = price - prev;
    return {
      price,
      prev,
      delta,
      isSpotlight: itemId === this.spotlightCropId,
      trend: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    };
  }

  getSpotlightCrop() {
    return CROP_BY_ID[this.spotlightCropId] || HEIRLOOM_CROPS[0];
  }

  serialize() {
    return {
      seed: this.seed,
      seasonForecasts: this.seasonForecasts,
      prices: this.prices,
      yesterdayPrices: this.yesterdayPrices,
      supplyPressure: this.supplyPressure,
      spotlightCropId: this.spotlightCropId,
    };
  }

  restore(snapshot) {
    if (!snapshot) return;
    if (snapshot.seed) this.seed = snapshot.seed;
    if (snapshot.seasonForecasts) this.seasonForecasts = { ...snapshot.seasonForecasts };
    if (snapshot.prices) this.prices = { ...snapshot.prices };
    if (snapshot.yesterdayPrices) this.yesterdayPrices = { ...snapshot.yesterdayPrices };
    if (snapshot.supplyPressure) this.supplyPressure = { ...snapshot.supplyPressure };
    if (snapshot.spotlightCropId) this.spotlightCropId = snapshot.spotlightCropId;
  }
}
