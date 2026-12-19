# Senja Sky Courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/rsyh17/senja-sky-courier-1912/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/rsyh17/senja-sky-courier-1912/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

An original sunset flight game for the browser, entered in make.fun's
[best flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200).
You are the archipelago's mail pilot: thread the golden rings in order over
islands and lagoon, keep clear of storm cells, watch fuel and hull, then land
the little cream-and-teal plane on Pulau Senja's lit runway.

## How to play

- **Enter** — start the sortie; **1–3** — choose Ring Run, Storm Mail or Sunset Landing.
- **Arrow keys / WASD** — pitch and bank. **Shift / Ctrl** — throttle up and down.
- Hold the **mouse** and move it to steer; **P** pauses, **R** restarts.
- Altitude, airspeed and heading tapes flank the view; the lit panel carries
  throttle, fuel, hull and attitude gauges.
- Slow and steep stalls. Storm cells shake the airframe and cost hull.
- After the last ring, fly the glide path, flare over the numbers, and touch
  down slow and centred for the best grade.

## Run it

Play in a browser (no build step, no network, no libraries):

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000/
```

Hand the entry in (copies `game/` and `screenshots/` to the output
directory and writes `dossier.json`):

```sh
node main.ts                              # writes to /output
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts  # or anywhere else
```

## Layout

- `game/index.html` — the page shell
- `game/style.css` — letterboxing and fallback text
- `game/src/main.js` — game state, flight model, main loop, screenshot presets
- `game/src/render.js` — sky, sea, islands, storm cells, rings, runway, plane
- `game/src/hud.js` — compass, tapes, instrument panel, title and debrief
- `game/src/missions.js` — the three sorties, ring courses and grading
- `game/src/input.js` — keyboard, mouse and touch controls
- `screenshots/` — browser renders of the game: cover, rings, landing, title
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `main.ts` — the hand-in program
