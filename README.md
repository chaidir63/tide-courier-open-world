# TIDELINE COURIER: Race the Rising Tide Before the Bridge Drowns — 9 Islands, 3 Tide Bridges, 12 Parcels

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/chaidir63/tide-courier-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/chaidir63/tide-courier-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)


A top-down open-world courier game in plain canvas ES modules — no build step,
no network, no external assets.

You are the archipelago's parcel courier. Nine named islands, each with its own
landmark (lighthouse, windmill, volcano, harbor, market, shrine, fort,
observatory, elder grove), are linked by three stone causeways and one small
sailboat. The tide rises and falls on a 90-second cycle: causeways flood from
the middle and drown completely at high tide, sandbanks disappear, and the
route you walked five minutes ago may force you to sail. Deliver all 12
parcels in the chain, discover every island, and collect coins along the way.

## How to play
- **WASD / arrow keys** — walk (and steer the boat)
- **Shift** — sprint
- **E** — pick up / deliver a parcel, board or leave the boat, call the boat to a dock
- **Space** — ring the courier bell
- **Mouse click** — walk to a point
- **R** — restart after winning

Watch the tide gauge: when it says bridges are flooding, either hurry across
or head for a dock. The dashed gold line always points at your current task.

## Run locally
```
node serve.ts        # serves game/ on http://localhost:8080
```
Deterministic seed via `?seed=`; screenshot staging via
`?shot=cover|map|boat|delivery&seed=1` (see shots.json).

## Structure
`game/src/` is split one job per file: `config`, `world-data` (9 islands,
3 bridges, 12-parcel chain), `tide`, `player`, `boat`, `quests`, `input`,
`audio`, `render-world`, `render-actors`, `hud` (minimap + tide gauge),
`shots`, `main`.
