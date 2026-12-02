// Seasonal Villager Orders, Harvest Fair Ribbon scoring, and the Plant-Now vs. Season-Rewards
// empty-bed advisor helping gardeners weigh rapid turnover against high-value seasonal payoffs.

import { CROP_BY_ID, getCropsForSeason } from '../data/heirloom-crops.js';
import { DAYS_PER_SEASON } from '../data/seasons-and-weather.js';
import { evaluateCropRotation } from './soil-and-moisture.js';
import { HONEY_ITEM_ID, MARKET_EXTRA_ITEMS } from './weather-and-market.js';

export const SEASON_VILLAGER_ORDERS = {
  spring: [
    {
      id: 'spring_baker_tart',
      villager: 'Bramble the Baker',
      title: 'Berry & Hearth Crate',
      requires: [
        { itemId: 'meadowbell_berry', qty: 3 },
        { itemId: 'hearth_tomato', qty: 2 },
      ],
      rewardGold: 95,
      ribbonPoints: 1,
      blurb: 'Fresh berry tarts and tomato galettes for the Spring Fair table.',
    },
    {
      id: 'spring_apothecary',
      villager: 'Alder the Herbalist',
      title: 'Crisp Tonic Bundle',
      requires: [
        { itemId: 'dew_radish', qty: 3 },
        { itemId: 'linden_lavender', qty: 2 },
      ],
      rewardGold: 78,
      ribbonPoints: 1,
      blurb: 'Early spring roots paired with soothing violet lavender sprigs.',
    },
    {
      id: 'spring_florist',
      villager: 'Clara the Florist',
      title: 'Sunlit Pollinator Bouquet',
      requires: [
        { itemId: 'gilded_sunburst', qty: 2 },
        { itemId: HONEY_ITEM_ID, qty: 1 },
      ],
      rewardGold: 135,
      ribbonPoints: 2,
      blurb: 'Golden sunflowers and wildflower honey for the terrace pavilion.',
    },
  ],
  summer: [
    {
      id: 'summer_kitchen',
      villager: 'Maren the Innkeeper',
      title: 'Solstice Roast Platter',
      requires: [
        { itemId: 'amber_pepper', qty: 3 },
        { itemId: 'hearth_tomato', qty: 3 },
      ],
      rewardGold: 145,
      ribbonPoints: 1,
      blurb: 'Sun-ripened peppers and scarlet tomatoes for Solstice eve.',
    },
    {
      id: 'summer_melon_prize',
      villager: 'Judge Hawthorne',
      title: 'Grand Melon Entry',
      requires: [
        { itemId: 'cloudberry_melon', qty: 2 },
        { itemId: 'saffron_marigold', qty: 2 },
      ],
      rewardGold: 215,
      ribbonPoints: 2,
      blurb: 'Twin honey melons framed in marigold garlands for top fair honors.',
    },
  ],
  autumn: [
    {
      id: 'autumn_hearth',
      villager: 'Bramble the Baker',
      title: 'Lantern Squash Feast',
      requires: [
        { itemId: 'honeyglow_squash', qty: 2 },
        { itemId: 'ember_turnip', qty: 3 },
      ],
      rewardGold: 195,
      ribbonPoints: 1,
      blurb: 'Ribbed golden squash and frost-sweet turnips for the Harvest Gala.',
    },
    {
      id: 'autumn_spice_guild',
      villager: 'Sora the Spice Merchant',
      title: 'Crimson Saffron Chest',
      requires: [
        { itemId: 'copper_saffron', qty: 2 },
        { itemId: 'starlight_dahlia', qty: 2 },
      ],
      rewardGold: 275,
      ribbonPoints: 2,
      blurb: 'Rare autumn crocus threads and florist dahlias for the guild auction.',
    },
  ],
  winter: [
    {
      id: 'winter_stew',
      villager: 'Maren the Innkeeper',
      title: 'Fireside Root Kettle',
      requires: [
        { itemId: 'frost_parsnip', qty: 3 },
        { itemId: 'crystal_leek', qty: 2 },
      ],
      rewardGold: 210,
      ribbonPoints: 1,
      blurb: 'Sweet frost parsnips and pearlescent leeks for snowbound travelers.',
    },
    {
      id: 'winter_conservatory',
      villager: 'Curator Linnea',
      title: 'Aurora Orchid Crate',
      requires: [
        { itemId: 'aurora_orchid', qty: 1 },
        { itemId: 'iceberry_currant', qty: 3 },
      ],
      rewardGold: 290,
      ribbonPoints: 2,
      blurb: 'A gleaming winter orchid and sapphire iceberries for the Frost Gala.',
    },
  ],
};

export function createSeasonOrdersState(seasonId) {
  const templates = SEASON_VILLAGER_ORDERS[seasonId] || SEASON_VILLAGER_ORDERS.spring;
  return templates.map((order) => ({
    ...order,
    completed: false,
  }));
}

export function getOwnedItemCount(harvestMap, itemId) {
  const bucket = harvestMap[itemId];
  if (!bucket) return 0;
  return (bucket.normal || 0) + (bucket.starred || 0);
}

export function evaluateOrderProgress(order, harvestMap) {
  const items = order.requires.map((req) => {
    const have = getOwnedItemCount(harvestMap, req.itemId);
    const def = CROP_BY_ID[req.itemId] || MARKET_EXTRA_ITEMS[req.itemId];
    return {
      itemId: req.itemId,
      shortName: def ? def.shortName : req.itemId,
      need: req.qty,
      have,
      met: have >= req.qty,
    };
  });
  return {
    items,
    ready: !order.completed && items.every((item) => item.met),
  };
}

export function getActiveVillagerOrder(orders) {
  if (!Array.isArray(orders) || orders.length === 0) return null;
  return orders.find((o) => !o.completed) || orders[orders.length - 1];
}

/**
 * Recommends a clear Plant-Now (fast cash-flow) vs. Season-Reward (high-value fair / multi-harvest)
 * strategic choice tailored to an empty bed's N-P-K fertility, crop rotation, and days remaining.
 */
export function buildEmptyBedPlantingChoice(world, bed) {
  const daysLeft = Math.max(1, DAYS_PER_SEASON - world.day + 1);
  const seasonal = getCropsForSeason(world.seasonId);
  if (seasonal.length === 0) return null;

  // Pick fastest quick-turn crop that fits days remaining
  const fastCandidates = seasonal
    .filter((c) => c.daysToGrow <= Math.min(3, daysLeft))
    .sort((a, b) => a.daysToGrow - b.daysToGrow || b.basePrice - a.basePrice);
  const fastCrop = fastCandidates[0] || seasonal[0];

  // Pick highest seasonal payoff (multi-harvest early in season, or fair trophy if enough days remain)
  const seasonCandidates = seasonal
    .filter((c) => c.id !== fastCrop.id && c.daysToGrow <= daysLeft + (bed.hasCloche ? 1 : 0))
    .sort((a, b) => {
      const aScore = a.regrowDays > 0 ? a.basePrice * a.yieldBase * 1.6 : a.basePrice;
      const bScore = b.regrowDays > 0 ? b.basePrice * b.yieldBase * 1.6 : b.basePrice;
      return bScore - aScore;
    });
  const seasonCrop = seasonCandidates[0] || seasonal[seasonal.length - 1];

  const fastRot = evaluateCropRotation(bed.soil, fastCrop);
  const seasonRot = evaluateCropRotation(bed.soil, seasonCrop);

  return {
    daysLeft,
    fast: {
      crop: fastCrop,
      label: `Now: ${fastCrop.shortName} (${fastCrop.daysToGrow}d · +${fastCrop.basePrice}g)`,
      rotated: fastRot.status === 'rotated',
    },
    season: {
      crop: seasonCrop,
      label: `Season: ${seasonCrop.shortName} (${seasonCrop.daysToGrow}d${seasonCrop.regrowDays ? ' Multi' : ''} · ${seasonCrop.basePrice}g)`,
      rotated: seasonRot.status === 'rotated',
    },
  };
}
