# emberward-turning-doors-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Gading123-alt/emberward-turning-doors-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Gading123-alt/emberward-turning-doors-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**TIDEWARDEN — the maze floods while you run.**

Five seeded chambers, each a braided 21×15 maze. Three brass keys hide
in the far dead ends; the EXIT gate stays locked until you hold all
three. Meanwhile the tide climbs one row every few seconds from the
bottom of the chamber, and two wardens hunt you by shortest path
through the same corridors. Deep water and a warden's catch each cost
+10 seconds. Every run is timed and step-counted, your route glows
behind you, and the map on the right fills in as you explore — with
the explored percentage counting up beside it.

Play with WASD or the arrow keys, or click any corridor and the runner
paths there. Add `?auto=1` and the autopilot plays the real game by
the real rules, nearest key first, then the gate.

## Run it

```sh
python3 -m http.server --directory game
# open http://localhost:8000
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
