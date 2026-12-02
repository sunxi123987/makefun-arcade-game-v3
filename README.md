# EMBERFALL

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sunxi123987/makefun-arcade-game-v3/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sunxi123987/makefun-arcade-game-v3/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**EMBERFALL** — catch the light, burn the dark. An original arcade game built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

You are a lantern-moth in a night garden. Golden embers rain from the sky — catch them before they fade. Ash-wisps hunt your lantern: burn them with ember bolts, chain kills into a combo up to x10, and dive below the frost line, where embers pay triple and the wisps quicken. Every fifth wave the Harvest Moon rises and the sky rains embers with nothing hunting you — a breather that pays for greed.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network requests, no build step — every file the game loads lives under `game/`.

| Control | Action |
| --- | --- |
| WASD / arrows | Fly |
| Mouse | Aim |
| Click / SPACE (hold) | Fire ember bolts |
| SHIFT | Dash — a short invulnerable blink |
| P | Pause |
| M | Mute |
| Enter / R | Start / restart (instant) |

Score sits at the top, lives (hearts) in the top-left corner, the wave number and hostiles left in the top-right, and game over shows the final score, the wave reached, the run's stats, and what felled you.

## The hunt

- **Cinder** — a burning coal that chases you head-on.
- **Wisp** — a zigzag ghost-flame, fast and hard to lead.
- **Splitter** — a hex seed that bursts into three cinders when it burns.
- **Spitter** — holds a ring around you and lobs slow orbs.
- **Brute** — a slow armoured ember-golem, six hits, worth 450.
- **Serpent** — a slithering chain of ember segments, head and coils both burn you.

Kills up close pay double (**POINT BLANK**). Embers caught below the frost line pay triple. Pickups drop from kills: **Oil** (rapid fire), **Magnet** (embers fly to you), **Ward** (blocks one hit), **Heart** (+1 life).

## Layout

- `game/` — the playable game (static files): `index.html` plus `src/` modules (`config`, `random`, `audio`, `input`, `waves`, `world`, `render`, `shots`, `autopilot`, `main`).
- `screenshots/` — 4 real renders of the game in a browser (wave 3, wave 6, game over, title).
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play-testing.
- `shots.json` — the four screenshot scenes (`?shot=play|late|end|start&seed=...`).

Verify the hand-in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
