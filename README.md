# SHARDFALL — a neon salvage arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/daring-otter-85/shardfall-arcade-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/daring-otter-85/shardfall-arcade-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pilot a salvage skiff through a falling shard field. Catch the golden star
shards, dodge the red void mines, chain catches into a combo multiplier, and
survive as many waves as you can. One rule learned in ten seconds, a hundred
rounds to master: the shards pay, the mines punish, and grazing a mine pays
for the nerve.

## How to play

- **Mouse or ← → / A D** — fly the skiff
- **P** — pause, **M** — mute, **R** or click — instant restart after game over
- Catch **gold shards** (+10 × combo), rare **cyan prisms** (+50)
- **Green cells** grant a shield (absorbs one mine hit); **violet magnets**
  pull shards toward the skiff for 6 seconds
- Catch shards quickly to build the combo (up to ×8); grazing a mine that
  screams past the hull pays +25
- Clear each wave's shard quota for a wave bonus, then the next wave falls
  faster with more mines. 3 lives; a mine hit costs one.

## Scoring

| Catch | Points |
|---|---|
| Gold shard | 10 × combo |
| Cyan prism | 50 × combo |
| Graze a mine | +25 flat |
| Wave clear bonus | 250 × wave |

Combo climbs one step every 5 chained catches (up to ×8) and resets when
a mine hits or 1.4 seconds pass without a catch. A run that reaches wave 5
with steady catching scores roughly 3,000–3,500.

## Run it

Static files, no build step, no network request:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Screenshot staging (deterministic with `?seed=N`):

- `?shot=start` — title screen
- `?shot=play` — mid-game action
- `?shot=wave` — a later wave at full combo
- `?shot=end` — game over with the final score

## Layout

- `game/index.html` — page and canvas
- `game/src/main.js` — bootstrap and game loop
- `game/src/world.js` — phases, waves, spawning, collisions, scoring
- `game/src/render.js` — all drawing: sky, skiff, HUD, screens
- `game/src/entities.js` — player, falling things, particles, popups
- `game/src/config.js` — every tuning number in one place
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/random.js` — seeded RNG for deterministic replays
- `game/src/shots.js` — screenshot staging
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` (Node 22, standard library only)

Original game, art, sounds and names — no assets from any other game.
MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=daring-otter-85&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
