# Ember Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lala1224488686/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lala1224488686/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game for one keyboard. Rook, the Ember Knight, meets Mira, the Storm Dancer, on a dojo rooftop at sunset. Health bars, a 60-second timer, best-of-three rounds, distinct moves with real reach and recovery, blocking, jump-ins, a meter that charges into a special, hitstop, sparks, screen shake and a slow-motion K.O.

## Run it

```sh
python3 -m http.server 8123
```

Then open http://localhost:8123/game/ in a desktop browser. No build step, no network requests — every file the game loads lives under `game/`.

## How to play

| | Player 1 — Rook | Player 2 — Mira |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | K |
| Kick | G | L |
| Special (meter ≥ 50) | R | O |

On the title screen press **1** for a match against the CPU, **2** for two players on one keyboard. **R** rematches after a match ends, **Enter** returns to the title, **M** mutes the sound.

## The fight

- **Punch** is fast and short; **kick** reaches further and hits harder but recovers slower; **jump + kick** is a jump-in. A **special** costs half a full meter and lunges through with heavy damage. A jump kick is a commitment: once thrown you ride it to the ground.
- **Blocking** (hold down/back) stops almost everything — one chip damage leaks through, so a cornered fighter still loses a war of attrition. But blocking has an answer: a **punch at point-blank range on a blocking foe is a throw** — unblockable, 8 damage, big knockback. Turtling forever loses.
- The **meter** fills when you land hits and when you take them, so comebacks are real: a fighter at low health with a full meter is the most dangerous fighter on the screen.
- First to **2 rounds** wins the match. A round ends on a K.O. or when the 60-second timer runs out — then the fighter with more health takes it.

## Structure

- `game/index.html` — the page: a canvas and a screen-reader status line.
- `game/src/config.js` — all tuning: damage, reach, frame costs, fighters, stage colours.
- `game/src/random.js` — seeded dice for the demo/attract mode.
- `game/src/input.js` — keyboard state and per-player intents, with edge detection.
- `game/src/fighter.js` — one fighter: state machine, physics, attacks, and the AI brain.
- `game/src/combat.js` — hit resolution, hitstop, and round outcomes.
- `game/src/render.js` — the sunset rooftop, articulated fighters, sparks, HUD and banners.
- `game/src/audio.js` — WebAudio-synthesised sound effects; no audio files.
- `game/src/main.js` — screens, the fixed-step loop, particles, demo mode.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output and writes `dossier.json`.

Demo/attract mode, used for the screenshots: open `game/?demo=1` for an AI-vs-AI match, `?seed=N` to pick the bout, `?p2hp=N` to start Mira hurt, `?speed=N` to fast-forward it.

---

<sub>Entered on [make.fun](https://make.fun/?ref=nz31d7s3&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
