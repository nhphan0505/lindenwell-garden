# lindenwell-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nhphan0505/lindenwell-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nhphan0505/lindenwell-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Lindenwell Garden** is an original, 100% offline HTML5 Canvas 2.5D botanical gardening game built across 12 clean ES modules with zero external network requests. Tend sunlit raised cedar beds through **Spring, Summer, and Autumn**, carry living soil moisture and compost fertility across days, pour water with a hammered-copper watering can refilled at the mossy stone well, attract bees with blooming pollinator flowers, place Copper Sprinklers, Cedar Beehives, and Glass Cloches, and sell star-quality harvests on the dynamic daily Farmers' Market.

![Lindenwell Garden — Thriving Terrace](./screenshots/01-cover-thriving-garden.jpg)

## Architecture (12 ES Modules + Vellum HUD)

- `game/index.html` & `game/styles/botanical-hud.css` — Sunlit Botanical Vellum 4-edge HUD leaving the raised garden beds as the central hero
- `game/main-garden.js` — 60fps game loop, keyboard (`1–6`, `WASD`/Arrows, `Space`, `E`, `R`, `B`, `M`) and pointer controls
- `game/data/crops-and-seasons.js` — 15 original heirloom crops across Spring, Summer & Autumn (fast roots, multi-harvest berries/vines, pollinator & pest-warding flowers)
- `game/simulation/soil-and-moisture.js` — Persistent soil moisture, compost mulch, drainage, waterlogging, weeds & pests carried between days
- `game/simulation/weather-and-market.js` — Seeded 12-day seasonal weather forecast (Sunny, Rainshower, Warm Breeze, Dew Frost, Sunburst) & dynamic daily market surges
- `game/simulation/garden-world.js` — 12-to-16 cedar bed grid, adjacency pollination & sprinkler auras, workshop structures, and `advanceDay()` overnight ledger
- `game/simulation/garden-presets-and-save.js` — LocalStorage almanac auto-save and deterministic simulation scenarios
- `game/entities/gardener-tools-and-hand.js` — 6 hand tools with copper watering can tilt & droplet arc physics
- `game/rendering/botanical-crop-sprites.js` — Procedural botanical sprites across all 5 visual growth stages + cached HUD icons
- `game/rendering/courtyard-scenery-painter.js` — Cached sunlit limestone terrace, stone garden wall, Stone Well, Market Chalkboard & Compost Bin
- `game/rendering/garden-canvas-renderer.js` — 2.5D cedar raised beds, dynamic soil visuals, cloches, pollinators, weather & watering can in hand
- `game/audio/garden-ambience-synth.js` — Offline Web Audio API procedural garden sound effects
- `game/ui/hud-calendar-inventory.js` — Season Calendar Ribbon, Seed Satchel, Harvest Basket, Oak Tool Dock, Morning Ledger & 15-Crop Almanac

## Run it

```sh
node serve.ts
# Open http://localhost:8080 in desktop Chrome
# Verify dossier locally:
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=33843bkt&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
