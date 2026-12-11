# Minis — technical plan

How the game is built. Gameplay rules are in [GAME_DESIGN.md](GAME_DESIGN.md), the look in [VISUAL_STYLE.md](VISUAL_STYLE.md).
Decided with the designer in a three-round question session. Nothing is set up yet: the setup happens with prototype 1.

## Platform
- **Browser first**, PC (keyboard and mouse).
- **Steam maybe later**, through a desktop wrapper (Electron or Tauri, to choose then). Until then, use nothing that would block a wrapper (no reliance on a web server, no browser-only services).
- Builds stay on the dev PC for now. Public or private hosting is decided later.

## Stack
| Part | Choice |
|---|---|
| Language | TypeScript 7, strict |
| Build and dev server | Vite 8 |
| Package manager | npm |
| Format and lint | Biome (one tool, standard settings) |
| Tests | Vitest |
| 3D | three.js (latest, 0.187 when decided), plain, no React |
| Text in the lab (terminal, labels) | troika-three-text |
| Bloom and color grading | pmndrs `postprocessing` |
| Animation (squish, wobble, tweens) | Our own springs and tweens |
| Effect physics (drips, debris) | Our own simple particles; Rapier only if really needed (ask first: it's big) |
| Audio | Our own small Web Audio wrapper |
| Debug panel | lil-gui (dev builds only) |

Libraries: small ones may be added freely (say so); ask before a big one. Start on the latest versions. `lookdev/` stays on its old versions as a frozen reference.

**Why plain three.js** (not React Three Fiber or Babylon.js): the interface is all inside the 3D lab, so React's strength (web UI) isn't needed, and it would add a layer between our fixed-step loop and the renderer. The look test is already plain three.js, so its code can be copied. Babylon.js was a fair option but would mean restarting the look test.

## Code layout
One package at the project root.

```
index.html
src/
  core/     the rules: board, pieces, merging, eggs, Minis, intakes, score. Imports nothing from the other folders, no three.js, no browser APIs.
  config/   all tunable numbers (in ticks and cells)
  render/   three.js scene; reads core state, never changes it
  audio/    Web Audio wrapper and the generated sounds
  input/    keys and mouse → commands for core
  app/      game loop, wiring, saving, screens
  debug/    tuning panel, stats, replay tools (dev only)
assets/     .glb models, fonts
tools/
  blender/  Python scripts that build the lab models
```

**Import rules** (enforced by lint): `core` imports only `config`. `render`, `audio` and `input` may import `core` and `config`, never each other. `app` wires everything. `debug` is left out of release builds.

## Game loop and determinism
- **Fixed step: 60 ticks per second.** `core` advances one tick at a time; rendering runs at the screen's rate and interpolates between ticks.
- In `core`, **time is counted in ticks, with whole numbers**. No seconds as decimals, no system clock, no `Math.random`.
- **One seeded random generator** inside `core`. Same seed + same inputs = same game, every time.
- Inputs reach `core` as commands stamped with a tick number. A run can be saved as seed + command list and replayed exactly.
- `config` may state values in seconds for readability, but they are turned into ticks once, at load.

## Models
- **Gameplay things in three.js code:** gel bodies, eggs, Minis, stone, debris. They change shape and wobble every frame, so they're built and animated in code (as in the look test).
- **Lab machines from Blender scripts:** tank, intakes, pedestal, injector, room props. Claude writes Python scripts in `tools/blender/`, Blender (4.5 installed) runs them, and they export `.glb` files to `assets/`. This gives bevels, detail and baked lighting, the quality bar in [VISUAL_STYLE.md](VISUAL_STYLE.md) section 4.
- Scripts are the source of truth: a model is changed by editing its script and running it again, never by hand-editing the `.glb`.

## Audio
- **Every sound is generated in code** with Web Audio (noise, oscillators, filters, envelopes): squelches, pops, the slurp, rain, fans, the iris clank, Mini squeaks.
- A small wrapper with volume buses (music, effects, ambience) and a calm-mode softening, following the sound notes in [VISUAL_STYLE.md](VISUAL_STYLE.md).

## Saving
- Browser storage (`localStorage`), one object with a **version number**, so older saves are upgraded instead of breaking.
- Holds: best score, settings (calm mode, volumes), first-launch flag.

## Input
- Keyboard and mouse now, through named actions (move, rotate, soft drop, hard drop, pause, pop), so rebinding and a gamepad can be added later without touching `core`.

## Tests
- **Unit tests** for every rule in `core` (merging, egg filling, pop rule, resolve order, Mini movement, scoring).
- **Replay tests:** a recorded seed + command list must reach exactly the same end state. They catch any change that breaks determinism.
- **Browser screenshot tests** later, once the look settles.

## Debug tools (dev builds only)
- Tuning panel for the config numbers.
- fps and draw-call counter.
- Seed and replay controls (restart with a seed, save and load a replay).
- Step one tick, slow motion.

## First step: prototype 1
"Is merge + eggs + popping fun on its own?" (the build plan in [GAME_DESIGN.md](GAME_DESIGN.md)).
- Built **inside the real project**: set up the stack above, write `core` with tests for pieces, merging, eggs and popping, and draw it with **grey boxes** in `render`.
- The rules engine is meant to be kept; the grey-box rendering is meant to be replaced.
