# Lantern Vale — race the living wind: 5 shards and a 3-ring cart race across 8 landmarks, where tailwinds double your speed and shortcuts beat the road

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/nurulmln/lantern-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/nurulmln/lantern-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Entered in the make.fun bounty: https://make.fun/bounty/best-open-world-game-20261224-0000

A complete open world game in plain canvas 2D — no build step, no assets,
no network. A storm scattered the Great Beacon's five lantern shards across
the vale: recover them from the windmill, the observatory, the falls, the
sunken ruins and the firefly grove, then relight the Beacon on the east
shore before night deepens.

## The world

- **A map that matches the ground** — minimap always on, full map on **M**
  with landmarks, shard markers and a dotted route along the real roads.
- **Race the living wind** — the Lantern Race pits your wind-cart against
  Wren's rival cart through three giant glowing rings: Firefly Grove, the
  falls bridge and Minnow Dock. The rings sit off the road, so every leg is
  a choice — Wren's fast road, or a cross-country shortcut gambled on the
  wind. Start at the festival arch in Emberwick market.
- **Ride the living wind** — one vale-wide wind turns every 28 seconds on a
  forecast shown in the HUD compass and as arrows on the map. Run with it
  and your wind-cart or sailboat doubles speed; fight it and you crawl at
  half pace, so the best route — road, river or lake — changes while you
  play. Ribbons streaming over the ground show the heading at a glance.
- **Cross it your way** — on foot with sprint and stamina, by wind-cart
  (fast on roads, slow cross-country), or by sailboat down the river and
  across the lake.
- **Landmarks to navigate by** — Emberwick Village, Tiller Windmill,
  Starwatch Observatory, Veilwater Falls, Sunken Bell Ruins, Minnow Dock,
  Firefly Grove and the Great Beacon, each discovered as you reach it.
- **Tasks** — the main shard errand, plus Sella's glow-herb gathering and
  Pip's warm-parcel delivery against the clock.
- **Life** — villagers to talk to, marsh slimes to bonk, coins on the roads,
  XP and levels, a day that slides into dusk and night, fireflies, and a
  procedural WebAudio theme.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

- **WASD / arrows** — move · **Shift** — sprint
- **E** — talk / gather / light the Beacon · **F** — ride cart or boat
- **Mouse** — aim · **Click / Space** — swing · **Wheel** — zoom
- **M** — full map & route · **P** — pause · **R** — restart · **O** — mute

## Layout

- `game/js/world.js` — geography: biomes, river, roads, landmarks, flora
- `game/js/render.js` — painterly 2.5D rendering, structures, vehicles
- `game/js/hud.js` — quest panel, minimap, full map, dialogue
- `game/js/quests.js` — main errand, side tasks, dialogue
- `game/js/wind.js` — the living wind: forecast, tailwind/headwind routing
- `game/js/race.js` — the Lantern Race: rival cart, rings, positions
- `game/js/input.js`, `game/js/audio.js` — controls, procedural sound
- `game/js/main.js` — loop, movement, combat, route-finding, day cycle
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via the kit's `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.
