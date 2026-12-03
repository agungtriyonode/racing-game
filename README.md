# SLIPSTREAM — The Last Corner

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/agungtriyonode/racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/agungtriyonode/racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original top-down racing game for the make.fun bounty "Make the best
racing game" ($100). One coastal circuit, five cars, three laps — and a
signature mechanic that is not nitro: **PRESSURE DRAFT**.

## The twist — PRESSURE DRAFT

- Follow a rival inside the trapezoid draft cone behind their car and
  your PRESSURE meter charges (watch the airflow ribbons link the cars).
- Spend a full meter with SPACE: a 1.4 s boost at 1.8x acceleration —
  but only with a near-straight wheel and tyres on the road, or the car
  refuses with a buzz. A 2 s lockout follows.
- Sit too close into a corner instead and DIRTY AIR cuts your grip to
  72%: the draft helps you chase, it never wins the race for you.

## The race

- **CLIFFSIDE RUN** — one non-crossing coastal loop with a readable
  rhythm: long straight, braking zone with 3-2-1 boards, a tight
  hairpin past the cliffs, an S-bend, and the final straight home.
- **Three cars, three characters** — KITE the featherweight (darts
  through the hairpin), ANCHOR the heavyweight (owns the straights,
  brakes early), VOLT the all-rounder (holds a draft like a magnet).
  They differ in handling, not just paint: a velocity-lag physics model
  splits speed into forward and lateral parts, so braking early and
  taking the racing line is measurably faster than charging in.
- **Four rival AI** on a precomputed racing line with per-car braking
  profiles: they brake before corners, fight each other, and can
  overtake — no teleporting, no waiting, rubber-banding capped at ±4%.
- Lap counter, position, speed readout, pressure meter, live minimap,
  countdown start, photo-finish results and an instant rematch (R).

## Controls

W A S D or arrow keys to drive, SPACE for the Pressure boost, R to
rematch. Mouse picks a car on the menu. Fully offline: plain static
files under `game/`, no libraries, no network.

## Layout

`game/index.html` loads classic scripts from `game/src/`, one job each:
track geometry and queries, racing line and speed profiles, car physics,
the Pressure Draft rules, rival drivers, race state, rendering and HUD,
synthesized audio, and `?shot=` staging that produces the screenshots
from the real simulation. `main.ts` copies `game/` and `screenshots/`
to the output directory and writes the dossier with the vendored kit
library. `node serve.ts` plays it locally.
