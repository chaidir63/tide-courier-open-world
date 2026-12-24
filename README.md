# TIDELINE COURIER: Race the Rising Tide Before the Bridge Drowns — 9 Islands, 3 Tide Bridges, 12 Parcels

![Best Open World Game 2026](https://make.fun/badge/best-open-world-game-20261224-0000.svg) [![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/chaidir63/tide-courier-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard) [![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/chaidir63/tide-courier-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A top-down open-world archipelago courier game. Navigate 9 named islands connected by 3 causeway bridges that sink beneath a 90-second rising tide. Deliver 12 parcels in a chaining quest — each pickup leads to a new delivery, racing against the water before bridges drown and routes close.

## The World

- **9 Islands:** Harborhaven (start), Lantern Cay, Millfield, Emberpeak, Bazaar Bay, Shrine Shoal, Fort Gullrock, Stargaze Atoll, Eldergrove. Each island features a unique landmark: lighthouse, windmill, volcano, harbor, market, shrine, fort, observatory, or grove.
- **3 Tide Bridges:** Lantern Causeway (Harborhaven → Lantern Cay), Mill Causeway (Millfield → Bazaar Bay), Shrine Causeway (Bazaar Bay → Shrine Shoal). Bridges open at low tide, flood midway, drown at high tide.
- **12-Parcel Chain:** A sequential delivery quest. Some legs cross bridges, others require the boat.
- **Dynamic Tide:** 90-second cycle. Tide gauge shows rising/falling status and bridge state.
- **Boat:** Sailboat moored at Harborhaven. Board, sail, leave at shore, or call to docks.

## How to Play

| Control | Action |
|---------|--------|
| **WASD / Arrow keys** | Move the courier |
| **Shift** | Sprint (340 u/s vs 235) |
| **E** | Interact: pickup/deliver parcels, board/leave boat, call boat to dock |
| **Space** | Ring the bell |
| **Mouse click** | Set click-to-move goal |
| **R** | Restart after winning |

## Gameplay

- **Delivery:** Walk or sail to the marked quest target. Interact near the sender/recipient spot to pick up or deliver parcels.
- **Tide Management:** Bridges flood between tide levels 0.5–0.72. At high tide (>0.72) they drown. Plan your route through the 90-second cycle.
- **Coins & Shells:** Scattered on sand and grass for 10 points each.
- **Island Discovery:** First time you step on an island, you earn +25 discovery score.
- **Winning:** Deliver all 12 parcels. The win overlay shows your time, score, and coins.

## Run Locally

Serve the game with Node.js:

```bash
node serve.ts
```

Then open http://localhost:8080. The game runs entirely offline — no network requests, no external assets, no libraries.

Screenshot staging via query parameters: `?shot=cover|map|boat|delivery&seed=1` (see shots.json).

## Structure

```
game/
├── index.html          # Entry page, canvas, module script
└── src/                # One job per file
  ├── config.js       # Constants, RNG, coordinate transforms
  ├── world-data.js   # 9 islands, 3 bridges, 12-parcel chain, decor
  ├── tide.js         # 90s tide cycle, bridge states, wading
  ├── audio.js        # WebAudio SFX (pickup, deliver, bell, etc.)
  ├── input.js        # Keyboard + mouse abstractions
  ├── quests.js       # Parcel chain state, pickup/deliver logic
  ├── player.js       # Courier movement, wading, collision
  ├── boat.js         # Boat physics, boarding, calling
  ├── render-world.js # Water, islands, bridges, landmarks, decor
  ├── render-actors.js# Courier, boat, particles, effects
  ├── hud.js          # HUD: banner, minimap, tide gauge, overlays
  ├── shots.js        # Deterministic screenshot staging
  └── main.js         # Bootstrap, rAF loop, window.__game
```

All code uses plain ES modules — no bundlers, no build steps, no network. The game runs in any modern browser.

