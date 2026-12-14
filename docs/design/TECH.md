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
| 3D | three.js (latest, 0.187 when decided), plain, no React, **WebGPURenderer** (`three/webgpu`) with automatic WebGL 2 fallback. Version pinned. |
| Shaders | **TSL** (`three/tsl`) node materials only. No `ShaderMaterial` or `onBeforeCompile` (they don't run on WebGPURenderer). |
| Text in the lab (terminal, labels) | troika-three-text |
| Post-processing | three.js built-in **RenderPipeline** (`three/addons/tsl/display/`) plus our own **ink-and-dither** pass in TSL. Not pmndrs `postprocessing` (WebGL only). |
| Animation (squish, wobble, tweens) | Our own springs and tweens, plus `maath` (pmndrs, small) for smooth damping. GSAP or Theatre.js only later, for cutscenes. |
| Effect physics (drips, debris) | Our own simple particles; Rapier only if really needed (ask first: it's big) |
| Audio | Our own small Web Audio wrapper |
| Debug panel | lil-gui, `stats-gl` (GPU time) and the three.js Inspector (dev builds only) |
| Model optimization | `@gltf-transform/cli` at build time: Meshopt geometry, KTX2 textures, pruning |

Libraries: small ones may be added freely (say so); ask before a big one. Start on the latest versions. `lookdev/` stays on its old versions as a frozen reference.

**Why WebGPURenderer:** it's the advice for new projects in 2026, its built-in pipeline has the effects we need (and selective bloom through an emissive layer), and TSL code also runs on the WebGL 2 fallback. Costs: the API changes almost every release (pin the version, read the migration notes before upgrading) and it isn't automatically faster (measure). The look test's one `onBeforeCompile` hook and its EffectComposer chain get rewritten in TSL when copied.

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

## Rendering playbook
Agreed from research on how professional three.js work is made. Each point serves [VISUAL_STYLE.md](VISUAL_STYLE.md).

**Color and light**
- Linear color workflow, sRGB output, always a tone mapper: **AgX or Khronos Neutral** (not ACES, which shifts saturated colors). Tune exposure.
- **Light changes during a run** (sun, clouds, rain; VISUAL_STYLE.md). So the soft light is **baked twice**, sunny and cloudy, and the two lightmaps are **blended** in the shader as the weather changes. One small real-time key light remains for the jelly's shine and the Minis' shadows; the desk lamp fades in as an emissive plus a baked or cheap light. Emissive glows for eggs, intakes, digits, gauges and bulbs.
- **The tank's inner light** stays constant while the room dims.
- **Baked lighting for the static lab and tank:** Blender scripts bake AO and light into textures on a second UV set. glTF can't carry lightmaps, so export the lightmap in the AO slot and move it to `lightMap` on load.
- **Shadows only where they matter:** few casters, a shadow camera fitted tightly to the tank, static shadows not re-rendered every frame (`shadow.autoUpdate = false`). Soft blob shadows under small things.
- **A deeper teal inside the tank** and slightly softer, paler room values pull the tank forward.

**Post-processing**
- December 2026: the look is now **soft toy 3D** with only a **light ink touch, to test** ([VISUAL_STYLE.md](VISUAL_STYLE.md) section 2b). Default chain: scene pass, GTAO, tone mapping (AgX/Neutral), a small bloom on the signal things only, SMAA.
- The full ink-and-dither recipe below is **on hold**. Reuse its pieces (thin ink edges from depth and normals, a little shadow dither) for the ink-touch test.

*On hold: the ink-and-dither chain* (RenderPipeline, in this order)
- **Scene pass at half resolution** (the 2x art pixels), with MRT outputs: colour, normal + depth (for ink edges), and a **signal layer** (eggs, open intakes, danger, Minis: colour plus mask).
- **GTAO** feeds contact darkness into the shading before it's quantized, so it shows up as hatching and darker dither.
- **Tone mapping** (AgX/Neutral), then **palette quantize with an ordered Bayer dither** onto a 6 to 8 colour palette. This replaces the LUT.
- **Hatching** in all shadows, denser when darker. Screen-space hatching swims on moving pieces: try anchoring it to the object or the board grid if it distracts.
- **Thin ink edges** from depth and normal discontinuities, 1 art pixel wide.
- **Paper tone** in the lights, optional faint grain.
- **Composite the signal layer on top at full colour**, then upscale with nearest filtering to the screen. A small bloom on the signal layer only, if it helps.
- No SMAA/FXAA: the pixel look replaces anti-aliasing.

**Materials**
- **Gel (jelly):** opaque, with a fresnel rim, a soft inner core and a glossy highlight. Low glow.
- **Minis:** soft 3D white with soft shading, no outline, no glow.
- Anything inside gel is opaque. Keep transparent surfaces few and large.

**Performance**
- **Draw calls: target about 150** (the look test needed about 655). `InstancedMesh` for repeated things (rivets, eggs, bulbs), `BatchedMesh` for different shapes sharing a material, merge the static lab, share materials. Check `renderer.info`.
- Compress every `.glb` with gltf-transform (Meshopt, KTX2).
- **No stutters:** `compileAsync` behind the loading screen, pixel ratio capped at 2, object pools instead of creating and disposing during play.
- Use `Timer` (not the deprecated `Clock`) and `setAnimationLoop`.
- Measure GPU time with stats-gl on every rendering change; test on a weak laptop.

## Render look test (December 2026)
- Lives in a **new folder, `lookdev-bright/`**, on the game's stack: three.js **0.187** pinned, `WebGPURenderer` and TSL, Vite, TypeScript. Not inside `lookdev/`, which is frozen on three.js 0.170 with WebGLRenderer and EffectComposer, so its code would not carry into the game.
- Models are built in code (rounded boxes, capsules, pipes) for now; Blender later.
- **Draw calls from day one:** instance repeated things (jars, books, bulbs, rivets, Mini parts) and merge the static room. Target 60 fps at 1080p on the dev machine, about 150 draw calls.
- Check every API against the 0.187 docs before use (CLAUDE.md). In 0.187 the post-processing class is `RenderPipeline` (`PostProcessing` is a deprecated alias); call `await renderer.init()` before `PMREMGenerator.fromScene()`.
- **Tone mapping: Neutral, not AgX.** AgX turned the pastels grey in the first test.
- Milestone 1 measured on the dev machine: 120 fps (the cap) and 115 draw calls at 1920×1080 on WebGPU, with shadows, GTAO at full resolution and bloom. Known issue: GTAO leaves a grainy halo on the frame edges; try its denoise or temporal filtering in a later milestone.
- The milestones and the page's controls are in ISSUES.md #3.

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
- Built **inside the real project**: set up the stack above and write `core` with tests for pieces, merging, eggs and popping.
- **Prototype look (decided 2026-12-14):** very simple and flat, modelled on the designer's earlier game *Breakout Orbit* (a single HTML file; the designer has it). It is a playtest tool, not the game's look:
  - Warm paper palette: page `#e6e2d4`, board `#eeebdf`, ink `#3b392f`, soft text `#8d8976`, and six warm greys from `#6f6b5a` to `#d5cfb8` for the bodies. A dark variant follows the system setting.
  - A board with large rounded corners and a soft shadow; rounded cells; small squash and particle feedback.
  - Nunito, uppercase with wide letter spacing. Score and other readouts in a plain row above the board; start, pause and game-over as an overlay card with a pill button.
  - A side debug panel with sliders for the config numbers, in sections that fold.
  - Only the game's signal colours stand out (amber eggs; later cyan intakes and danger red), so the playtest already reads like the real game.
- **Recommended drawing:** Canvas 2D in a prototype view (as *Breakout Orbit* did), not three.js: it matches the flat look and costs far less. The three.js renderer comes later with the real visuals.
- For this prototype only, the "diegetic UI" and "ink and dither" rules are set aside: they apply to the real game's visuals.
- The rules engine is meant to be kept; the prototype view is meant to be replaced.
