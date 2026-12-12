# emberward-turning-doors-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Gading123-alt/emberward-turning-doors-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Gading123-alt/emberward-turning-doors-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**EMBERWARD — the maze turns its doors while you run.** A lantern-bearer
races 5 seeded stone chambers (21×13 up to 31×17) for 2–4 ember keys that
unlock a marked EXIT gate, while 3–12 turning doors swing open and shut on
a readable clock ring and 1–4 hooded wardens hunt by lantern-light
(caught: +10s, back to the last lit shrine). Every run is timed to the
tenth, counted in steps, judged against par for 1–3 stars, and mapped
live: the side-panel map fills gold as you walk, footprints darken where
you loop, and chalk marks your dead ends. Tools change the route — a
compass thread to the nearest key or gate (+3s), a stamina dash, click-to-
route pathfinding — and all sound (footsteps, door creaks, key chimes, a
warden drone that swells as one nears) is synthesized, no audio files.

## Play

Open `game/index.html` in a desktop browser — static files, no network.
Arrows/WASD move, click a corridor to route there, SHIFT dash, Q compass,
C chalk, R restart, M sound, P pause.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output and
writes `dossier.json` via the kit's `buildDossier` in
`vendor/makefun-game.ts` (unchanged). Source is split one job per file:
`maze.js` carves and braids chambers, `levels.js` holds the five
chambers, `render.js` draws chamber, panel and filling map, `main.js`
runs doors, wardens and the counted run, `autopilot.js` routes keys→gate,
`input.js`, `audio.js` and `particles.js` do exactly what they say.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
