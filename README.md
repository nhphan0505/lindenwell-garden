# lindenwell-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nhphan0505/lindenwell-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nhphan0505/lindenwell-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/reward?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Lindenwell Garden** is an original, 100% offline HTML5 Canvas 2.5D botanical conservatory gardening game built across 15 focused ES modules with zero external network requests. Tend full-bleed raised cedar beds across all **4 full seasons (Spring, Summer, Autumn, and Winter)** with **24 original heirloom crops**, persistent **N-P-K soil chemistry, moisture, and crop rotation** that carry between days, a gloved gardener's hand pouring a hammered-copper watering can refilled at the mossy Stone Well, **Villager Orders & Harvest Fair Ribbons**, **Copper Drip Lines, Sprinklers, Cedar Beehives, Glass Cloches, and a Heated Conservatory Glasshouse**, plus tactile Web Audio SFX and gentle garden ambience.

![Lindenwell Garden — Thriving Conservatory](./screenshots/01-cover-thriving-garden.jpg)

## Architecture (15 Single-Responsibility ES Modules)

- `game/index.html` & `game/styles/botanical-hud.css` — Full-bleed conservatory layout with slim Top Calendar Ribbon and Unified Bottom Oak Potting-Bench (Seed Satchel | Tools | Harvest Basket) leaving ~79% of the screen to the living garden
- `game/main-garden.js` — 60fps game controller, keyboard (`1–6`, `WASD`/Arrows, `Space`, `E`, `R`, `B`, `M`, `Q`) and pointer interactions
- `game/data/seasons-and-weather.js` — 4 seasons (`Spring`, `Summer`, `Autumn`, `Winter`), 6 weather types, 6 hand tools, and 7 conservatory upgrades
- `game/data/heirloom-crops.js` — 24 original heirloom crops spanning fast cash-flow roots, nitrogen-fixing legumes, multi-harvest vines/berries, pollinator flowers, and Fair trophies
- `game/simulation/soil-and-moisture.js` — Persistent soil moisture, N-P-K nutrients, nitrogen fixation, crop rotation bonuses, compost mulch, drainage, weeds & pests carried overnight
- `game/simulation/weather-and-market.js` — Seeded 12-day seasonal weather forecasts (Sun, Rain, Breeze, Frost, Snow, Sunburst) & dynamic daily Farmers' Market surges
- `game/simulation/villager-orders-and-fair.js` — Seasonal Villager Orders, Harvest Fair ribbon scoring, and empty-bed Plant-Now vs. Season-Rewards advisor
- `game/simulation/garden-world.js` — 12-to-16 raised cedar bed grid, pollination & irrigation auras, Glasshouse warmth, and overnight `advanceDay()` ledger
- `game/simulation/garden-presets-and-save.js` — LocalStorage almanac auto-save and deterministic multi-day showcase scenarios
- `game/entities/gardener-tools-and-hand.js` — 6 hand tools with copper watering can tilt, sparkling droplet arc physics & harvest popups
- `game/rendering/botanical-crop-sprites.js` — Procedural botanical sprites for all 24 crops across all 5 visual growth stages + cached HUD icons
- `game/rendering/bed-and-structures-painter.js` — 2.5D cedar raised beds with dual Water + N-P-K gauges, Drip Lines, Sprinklers, Beehives, Cloches & gloved Copper Watering Can in hand
- `game/rendering/courtyard-scenery-painter.js` — Cached 4-season conservatory skyline, arched pergola with lanterns, cobblestone parterre, Stone Well, Villager Order Noticeboard, Striped-Awning Market Chalkboard & Compost Bin
- `game/rendering/garden-canvas-renderer.js` — Full-bleed layout compositor, hit-testing, pollinators, weather particles (rain/snow/petals) & floating popups
- `game/audio/garden-sfx-and-ambience.js` — Offline Web Audio API tactile gardening SFX (sow, pour, refill, dig, compost, snip, harvest chime, coin, bell, fair fanfare) & gentle breeze ambience
- `game/ui/hud-calendar-inventory.js` — 4-Season Calendar Ribbon, Bottom Potting-Bench HUD, Bold Bed N-P-K Advisor, Morning Ledger & 24-Crop Almanac

## Run it

```sh
node serve.ts
# Open http://localhost:8080 in desktop Chrome
# Verify dossier locally:
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=33843bkt&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
