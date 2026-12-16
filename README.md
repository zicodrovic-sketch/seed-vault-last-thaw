# SEED VAULT: LAST THAW

**12 Vaults · 168 Differences · Wrong Click = 7 Minutes Closer to Meltdown**

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![make.fun rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zicodrovic-sketch/seed-vault-last-thaw/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![make.fun reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zicodrovic-sketch/seed-vault-last-thaw/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

You are the night keeper of an arctic seed vault. A thaw anomaly has quietly
rewritten the duplicate archive panels — jars swapped, gauges lying, tags
flipped, charts redrawn. Compare the **ARCHIVE** panel with the **LIVE**
panel, find all **14 alterations in each of the 12 vaults** (168 total), and
seal every vault before its thaw clock runs out.

## How to play

- **Click either panel** where the two disagree. A correct click pins a
  numbered marker on both panels and writes the tell into the keeper's log
  ("TEMP gauge needle rests at −15°, archive says −18°").
- **Wrong click = +7 thaw minutes.** The frost visibly retreats from the
  panel edges, meltwater drips in, and a seed jar cracks. Each vault starts
  with **84 minutes** to meltdown; at zero the vault melts and you retry.
- **Hint (+3 minutes)** pulses an amber ring around one unfound alteration.
- **Blink-compare** (button or hold `B`) flashes the live panel back to the
  archive so changes jump out. **Loupe** (`L`) gives a 2x magnifier.
- **Combo scoring:** consecutive finds raise your multiplier up to x5;
  a wrong click resets the streak.
- **Keyboard:** arrow keys move the crosshair, `Enter` clicks, `H` hint,
  `B` blink, `L` loupe, `N` next vault once sealed.
- Twelve named vaults — Arctic Oat from Svalbard to the Last Wild Wheat of
  the Fertile Crescent — each with its own palette, crop centrepiece and
  storage temperature. Seal all 12 for your final keeper rank.

Differences are generated deterministically (seeded RNG per vault) from 15
mutation types: jar colour/lid/label/seed-silhouette/fill/missing, gauge
needle, flipped tag, valve colour, sprout count, crate stencil, thermometer
level, chart bar, frost spread, and door-wheel spokes.

## Run it

Static site, no build step, no network, no external fonts or libraries —
procedural canvas art and WebAudio synth only.

```sh
# any static server, e.g.
python3 -m http.server 8000 --directory game
# then open http://localhost:8000
```

Deterministic screenshot states: `?shot=play&vault=1`, `?shot=thaw&vault=4`,
`?shot=map`, `?shot=sealed&vault=12` (see `shots.json`).

For the make.fun bundle, `main.ts` (Node 22) copies `game/` and
`screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json`:

```sh
node main.ts
```

## Layout

- `game/index.html` — shell, HUD, overlays, inline CSS (dark vault palette)
- `game/src/rng.js` — seeded RNG
- `game/src/vaults.js` — 12 vaults, procedural scenes, 14 differences each
- `game/src/render.js` — canvas drawing (jars, gauges, frost, markers, loupe)
- `game/src/game.js` — state, input, thaw clock, screens, screenshot states
- `game/src/audio.js` — WebAudio synth (chime, thud, seal chord, vault hum)
- `game/src/main.js` — boot

## License

MIT — see [LICENSE](LICENSE).
