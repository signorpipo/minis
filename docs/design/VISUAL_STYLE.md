# Minis — visual direction

The agreed visual direction for Minis, the evidence behind it, and what is still open.
Decisions were made with the designer through four reference rounds, seven concept frames, two 3D tests, a five-round question session on the game's look and a four-round session on the Minis.
Gameplay rules live in [GAME_DESIGN.md](GAME_DESIGN.md).

**Evidence at a glance.** Everything is saved in this project; the artifacts are private copies you can open from claude.ai.

| What | Local files (open in a browser) | Artifact |
|---|---|---|
| Concept frames v1 to v7, with the reviews and a version switch | [docs/art/concept/review.html](../art/concept/review.html) · drawings [v1.svg](../art/concept/v1.svg) to [v7.svg](../art/concept/v7.svg) · generators `gen.py` to `gen7.py` (`gen7.py` is current) | [link](https://claude.ai/artifact/FeWAT86JrVTE13o5Bc5SNC) |
| 3D look test (TypeScript + three.js) | source [lookdev/](../../lookdev/) · run `npm --prefix lookdev run dev` · build with `npm --prefix lookdev run build` | [link](https://claude.ai/artifact/PPP1H1taAv6LD5VbsU8Hhp) |
| First 3D mood test | [docs/art/mood-test/index.html](../art/mood-test/index.html) (loads three.js from the internet) | [link](https://claude.ai/artifact/XeT22WrSAsT96R9gV6QDiE) |
| Reference round 1 (20 games) | [docs/art/visual-inspiration/index.html](../art/visual-inspiration/index.html) (images load from Steam, needs internet) | none |
| Reference round 2 (30 games) | [docs/art/visual-inspiration/picker30.html](../art/visual-inspiration/picker30.html) (images saved in `img/`) | [link](https://claude.ai/artifact/PGM42M3JJBYaF42HW9WAQs) |
| Reference round 3 (30 games) | [docs/art/visual-inspiration/picker3.html](../art/visual-inspiration/picker3.html) | [link](https://claude.ai/artifact/SiHfLSyyWWYGD9uxNDDgVs) |
| Reference round 4 (30 indie games) | [docs/art/visual-inspiration/picker4.html](../art/visual-inspiration/picker4.html) | [link](https://claude.ai/artifact/71Rtc1pn4WBtwfFgdTeaRP) |
| Shader style picker (13 styles rendered live on the same scene) | [docs/art/shader-picker/index.html](../art/shader-picker/index.html) (loads three.js from the internet) | [link](https://claude.ai/artifact/T1NU2kWKYxtakhok8ehyAw) |
| Ink-and-dither variants (6 settings of the chosen look) | [docs/art/shader-picker/ink-dither.html](../art/shader-picker/ink-dither.html) (loads three.js from the internet) | [link](https://claude.ai/artifact/CqAn75hFEiKqJ69Lhx4ucq) |

Note: the older [Minis_Design_Decisions.pdf](../presentations/Minis_Design_Decisions.pdf) and [Minis_Slideshow](../presentations/Minis_Slideshow.html) were made before this visual work and don't include it.

---

## 1. The direction in one paragraph

A **glass culture tank in a dusky mad-scientist lab**, seen from one fixed camera like a small diorama world (Moncage is the closest reference). Real-time 3D redrawn by an **ink-and-dither filter** (see section 2b): a tiny dusk palette blended with an ordered dither, thin ink edges, hatching in the shadows, a cream paper tone in the light, fine chunky pixels. Under it, moody light: a dim blue-teal room, rain and lightning at a big arched window, and warm glows inside the tank. The pieces are **soft coloured gel**; **eggs glow inside** them with tiny embryos; **white Minis** with dark outlines walk on top and get **sucked out by round intakes**. **Everything is part of the lab**: score, gauges, next piece and menus are physical objects, not interface laid on top. The feeling is **playful, satisfying, eerie and darkly funny**.

## 2. Rules that every screen must follow

1. **Diegetic only.** No interface over the game. Every readout is an object in the lab.
2. **The tank owns the screen:** about 75% of the frame's height, centered. The room never competes with it.
3. **The camera is still during play.** It only moves in menus, pause, game over and records.
   - **Wide screens** show more of the lab room to the sides; the tank keeps its size and stays centered. Narrow screens keep the tank's full height.
4. **Reserved colors** (no other element may use them):
   - **White:** Minis only. Gel highlights and outlines use the gel's own color.
   - **Amber-cream:** eggs and life.
   - **Cyan:** open intake.
   - **Red-orange:** danger (panicked Minis, closing intake).
   - **Amber phosphor:** terminal screens (outside the tank).
   - **Gel:** cool tones only, teal to magenta.
5. **Readability first:**
   - Eggs must never look like Minis.
   - A poppable body must be obvious from anywhere.
   - A closing intake must be noticed from the corner of the eye.
6. **Glow is earned, not default** (from the 3D look test): only things that matter may glow (eggs, intakes, poppable bodies, screens). **Minis must not glow.** Bloom stays subtle; if everything glows, nothing reads.
   - Gel should still look **juicy** (a soft inner light and bright rims), now expressed as lighter palette steps and denser or lighter dither, not as real glow. A normal body must not bloom. The poppable signal is full colour plus strong outline.
7. **Light, not noise:** one key lamp, a soft backlight, warm glows. Few props, no floating signs or notes.
8. **Ink and dither over the whole frame; signals and Minis bypass it.** Amber eggs, cyan open intakes, red-orange danger and the white Minis are drawn at full colour on top of the filter, so they always pop out of the palette. In this look, "glow" (rule 6) means exactly this: the only full-colour things on screen.

## 2b. The ink-and-dither look
Chosen with the [shader style picker](../art/shader-picker/index.html) and a two-round question session (December 2026). The lab is still real 3D; a full-screen filter redraws it as a printed, retro-computer graphic novel.
- **Where:** the whole frame (room, tank, pieces). Signal colours and the Minis bypass it (rule 8).
- **Palette:** **6 to 8 colours** in a **dusk** mood: deep ink-teal darks, mid teals, and **cream paper** as the lightest tone. Example: `#0e1c22`, `#1f3b44`, `#2f6a68`, `#5fae9f`, `#a9c9b8`, `#efe6d2` (to tune). Gel colours map onto palette steps, so piece types stay distinguishable by tone and pattern.
- **Dither:** an **ordered (Bayer) dither** blends between neighbouring palette tones. It is the shading.
- **Pixels:** fine, **2x** (each art pixel is 2×2 screen pixels).
- **Ink:** **thin** edges along shapes (thinner than the rejected "ink everywhere" outlines).
- **Hatching:** pen hatching in **all shadows**, denser as it gets darker.
- **Paper:** a cream paper tone in the lights, maybe a faint grain.
- **Not pixel art:** nothing is hand-drawn pixel by pixel; it is a filter over 3D, so the camera, light and squish still work.
- Liked from the picker: Moebius ink hatching (paper tone, ink edges, flat colours, graphic-novel mood) and retro dither (chunky pixels, dither texture, tiny palette, retro computer feel), blended.

## 3. Decisions by area

### World and mood
- A **clean** lab (not messy), at **dusk**: mysterious, not horror. Tested darker versions were too creepy, and red floods were too strong.
- **Big arched rainy window** on the left (lightning, cool light on the floor). The sky stays darker than the tank.
- **Background lights for depth:** a soft teal backlight behind the tank, strip lights under the shelves lighting the jars.
- **The storm grows with speed:** heavier rain and more frequent lightning as the run gets faster.
- **Later idea:** full escalation, where a run starts in a bright lab and ends in darkness lit only by the tank.

### The tank
- A big glass incubator: riveted steel frame posts, a **domed riveted lid** with chrome trim, a rounded **pedestal console** with a chrome band and feet, "CULTURE 07" plate.
- Machines follow **retro 1950s-60s industrial design**: rounded, chunky, riveted, curved glass, chrome bezels.
- Tank back: soft dark gradient, no grid.

### Pieces, bodies and eggs
- **Soft gel** (like agar), squishy and wobbly, with a soft inner light (see rule 6). Each piece type has its own cool-toned color.
- **Gel palette** (7 colors, from the look test; a 5-color option merges sea into teal and purple into indigo): teal `#39c2b4`, sky `#52a8f0`, cobalt `#5b7cf2`, indigo `#8a6cf0`, purple `#b468e0`, magenta `#e0589f`, sea `#4fbf86`. Signals: egg `#ffc867`, open intake `#5fe0ff`, danger `#ff5a3d`, amber screens `#ffb347`.
- A body is **one fused gel shape with one outline**, with its **cell count** faintly engraved.
- **Poppable:** the gel glows brighter in its own color, with a thick outline in its own color.
- **Debris:** solid frosted grey-blue gel with cracks (never dashed or see-through).
- **Stone:** matte grey, rounded, with the Mini's **dot eyes engraved** (it was a Mini).
- **Eggs:** translucent amber shells with a soft glow and a **tiny curled embryo with an eye**, so you see a Mini growing. The forming egg is a dim dot.
- **Auto-pop warning:** the body **trembles and its eggs crack** shortly before. No alarm light.

### Minis
Decided in a dedicated question session (four rounds). Inspiration: the **cute-and-creepy traits** of Edmund McMillen's games (Super Meat Boy, The Binding of Isaac): bold crude outlines, simple shapes, a little gross but sympathetic. Traits only, never his characters.

**Look**
- **3D, rendered to look hand-drawn:** a thick, slightly uneven dark outline with a **subtle line boil** (the line wiggles slightly every few frames), and **two-tone cel shading** (white plus one grey shadow shape). No glow.
- The Minis **bypass the ink-and-dither filter** (rule 8): they keep this drawn look in full white on top of the dithered world, which makes them read instantly. Their outline weight next to the thin ink edges is still to tune (section 7).
- **Body:** a **round blob**, **opaque white**, **no limbs**, with a small **hair tuft** on top. **All identical.** About **0.8 of a cell** wide.
- **Face:** **black dot eyes that never change**, with two exceptions: **closed lines while sleeping** and **x eyes when dying**. **No mouth.** The **body does the acting.**
- **Slightly gross**, always coming from the lower front of the body (a hidden mouth): a **snot bubble** and **drool** while sleeping, **sweat drops** when panicked, **tears** before turning to stone, a **burp bubble** now and then.
- **Life shown by color:** bright white when young, slowly fading to grey. Approximate on purpose: the player manages many Minis.

**Acting (poses and movement)**
- **Calm:** oozes along like a slug, tuft swaying.
- **Happy** (near an open intake): stretches tall, small bounces.
- **Panicked:** white body with a **red-orange outline**, sweat, frantic hopping instead of oozing, tuft standing straight up.
- **Tired or old:** flatter and slower, tuft drooping, fading to grey.
- **Climbing:** a quick hop up **one cell**. Never two cells on its own.

**Living staircase**
- A Mini that cannot go any higher **stops and becomes a platform**:
  - First a **brace pose**: squats flat and firm like a cushion, eyes open looking up, tuft flattened. It must clearly read as "standing still, stand on me".
  - A platform fills **about one cell's height** (wider and flatter than a walking Mini), so it reads as exactly one step, even while squashed under a Mini.
  - If it stays stuck a long time, it **dozes off** (closed eyes, snot bubble, "z") and is still a platform.
- When a Mini steps onto a platform, the platform **squashes under the weight**, wobbles and holds.
- **Towers are allowed, but every move is one step up.** Stopped Minis form a staircase, never a column that a Mini could jump onto from the side.

**Key moments**
- **Hatching:** the egg bursts like a soap bubble; the Mini plops out, shakes itself and blinks.
- **Collected:** it stretches toward the intake like taffy, gets slurped in with a pop and tumbles up the tube (the same Minis then appear in the specimen jars).
- **Knocked** by a rolling ball or **lifted** by a landing piece: it tumbles or gets squashed flat, with **comic dizzy stars** (small and pale, never amber or red, so they don't read as eggs or danger).
- **Death (walking Mini):** tears, x eyes, curls into a ball, rolls downhill (knocking others), hardens into stone **with its dot eyes engraved**.
- **Death (platform Mini):** same tears and x eyes, but it hardens **in place** (no rolling), so the living stair becomes a real stone step.

### Intakes (where Minis are collected)
The Minis don't escape: the lab collects them as specimens.
- **Round riveted intakes** in the tank walls, with a **funnel mouth** into the tank, connected to glass tubes.
- **Open:** a spinning fan behind cyan light, air and dust swirling in, cyan light spilling into the tank. Collected Minis tumble up the tube.
- **Closing:** an **iris** closing, red light through the shrinking gap. No arrows or symbols.
- **Countdown:** 5 bulbs on the frame post under each intake, going out one by one.

### The tank as interface
- **Next piece:** an **injector tube** from the ceiling into the lid, above the spawn point. The tube swells into a glass bulb around the waiting piece; "bloop", it squeezes and spits the piece in.
- **Score:** the exact number on the amber pedestal screen. A **jar rack** next to the pedestal is just for fun: jars fill (10 Minis each), get a lid, slide left and drop into a collection crate.
- **Gauges** side by side on the pedestal: a **pressure gauge** for fall speed, a **needle gauge** for combo. The combo needle is the **timer**: it falls back as the 2.5 s window drains, with ×3 as a number.

### Screens and text
- **Retro terminal style, amber phosphor**, gentle scanlines, very little flicker.
- **Pedestal terminal:** menu, score, pause, game-over report.
- **Monitor hanging above the tank:** the scientist's live log, short darkly funny lines ("Specimen 112 is now a rock. Noted."). Updates only on calm events, never flashes.

### Scientist
- **Never fully seen.** To design later: a **brief glimpse during a lightning flash**, then darkness. Also gloved hands and a laugh.

### Menus and settings
- **The lab at rest:** the tank dim, the menu on the pedestal terminal (text list, blinking cursor).
- **Settings are physical switches and knobs** on the pedestal; each needs a keyboard route.
- **Calm mode switch:** softer lightning, less wobble, less camera motion. The 3-flashes-per-second limit applies always.
- **Records:** the camera glides to a **shelf of labelled jars** from past experiments; the best one glows.

### Transitions
- **Start:** full lab flythrough on first launch, ~2 s version later, always skippable. Ends with the tank lights flickering on and the first piece dropping.
- **Pause:** lights dim, everything freezes mid-motion, "PAUSED" on the terminal, the camera drifts.
- **Game over:** the glass cracks and everything freezes; the lights fade out; the scientist's monitor glitches, cracks and falls off its hinge; the camera settles on the pedestal terminal, which prints the experiment report.

### Movement and effects
- **Squishy everywhere.**
- **Falling piece:** always stretches while falling, more the faster it falls; jiggles on rotate and land; always reads exactly on the grid.
- **No ghost piece:** the player judges where it lands.
- **Merge:** gels flow together with a squish and a few bubbles (small).
- **Manual pop:** egg cells burst like soap bubbles, Minis tumble out (medium).
- **Line clear:** juicy **melt and drip** (~1 s); chained melts get faster (1 s, 0.6 s, 0.4 s).

### Sound (notes so far, to design properly later)
- **Old-horror-movie organic sounds:** squelchy, wet pops when eggs hatch and gels merge; a juicy melt for line clears.
- **The lab:** rain and thunder that grow with speed, the intake fans' whirr, the iris clank when an intake closes, the injector's "bloop", the slurp when a Mini is collected, a soft CRT hum from the screens.
- **The scientist:** a laugh (never seen), maybe tied to the lightning glimpse.
- **Minis:** tiny squeaks and burps; the platform squash; a sad little sigh before turning to stone. Panicked Minis are audibly frantic.
- The calm mode should also soften thunder and alarm-like sounds.

### Tech
- How each of these is built now (WebGPU, TSL, selective bloom, baking, performance targets) is in [TECH.md](TECH.md#rendering-playbook).
- **TypeScript + three.js** for the web, fixed camera, 2.5D.
- **Gel material:** opaque, with a rim and a soft core that the filter turns into palette steps. Real see-through gel nearly doubles draw calls and looks darker. (The glow-shell gel of the look test is dropped.)
- **The filter:** a full-screen pass, described in [TECH.md](TECH.md#rendering-playbook).
- **Minis:** toon shading (two tones) plus an inverted-hull outline with a small vertex wobble for the line boil.
- Anything inside see-through gel must be opaque, or it disappears.

## 4. The rendering quality bar

The 3D look test proved the direction can run in a browser, but the designer's verdict was clear: **it looks basic**. Better work exists in three.js, and the test is not at that level yet. Specifically:
- **Too much bloom everywhere**, so the image is confusing; **Minis glow too much**.
- Apart from the glow, the rendering is **very basic**: simple shapes, plain materials, flat light.

What the next level needs (none of this is a three.js limit):
1. **Restraint first:** cut bloom to the few things that matter (rule 6). Minis lose their glow.
2. **Real modelled assets** (Blender): bevelled, detailed, retro-industrial machines instead of primitive boxes and cylinders.
3. **Baked lighting and ambient occlusion** for the static lab and tank, so contact shadows and soft light come for free and cheaply.
4. **Art-directed materials:** worn metal, glass with real reflections, a custom gel shader (inner glow, soft rim, slight wobble) instead of stock materials.
5. **The ink-and-dither palette** (section 2b) does the color grading, plus the value plan from the concept reviews (darkest darks, brightest lights, one focal point).
6. Possibly **a concept artist** for one key frame and the Minis, to set a target to render towards.

Decision for now: **keep the look test as the technical base** and move on. Raise the rendering quality later, with the points above as the checklist.

## 5. Evidence

### References picked (four rounds of real screenshots)
- Round 1: Tinykin, INSIDE, Slime Rancher, TUNIC (vibe and render, none the target).
- Round 2: Little Nightmares II, Death's Door, Portal 2, Subnautica, Psychonauts 2.
- Round 3 (closest to the target): Little Nightmares III, Somerville, Hello Neighbor 2, Kena: Bridge of Spirits, Superliminal, Q.U.B.E. 2, Viewfinder, Stray, COCOON, DREDGE, The Gardens Between, Ratchet & Clank: Rift Apart, Hob.
- Round 4 (indie, fixed or side camera): White Shadows, Black The Fall, The Pedestrian, HUMANITY, Lara Croft GO, **Moncage (favorite)**, Bad North, Twelve Minutes, Pode.
- **Pattern:** real-time stylized 3D, strong moody lighting (light pools in darkness, glow, fog), polished and readable, cute-creepy or clean sci-fi, fixed camera on a contained space.
- **Not wanted:** hand-drawn or 2D art (Cuphead, Hollow Knight, Limbo, Ori), hand-made pixel art (a pixel and dither *filter over 3D* is now the look, section 2b), flat bright minimal (Pikuniku, Grow Home), realistic gritty (BioShock), microbe sims (Spore, Thrive), clay (The Swapper).

### Concept frames (flat vector, seven versions)
- **v1:** first sketch. **v2:** after a harsh self-review: bigger tank, fused bodies with counts, the color language, exits as portals.
- **v3:** the window's mood back, diegetic exit hatches. **v4:** interface built into the lab (console, gauges, jars, scientist's monitor).
- **v5:** fixes from a second harsh review: Minis vs eggs, next piece above spawn, white only for Minis, combo timer, red closing hatch, light and shadows.
- **v6:** injector, eggs with embryos, fan and iris intakes, background lights, bloomier gel, retro machines.
- **v7 (current):** v6 without the ghost piece, sign, doorway and scientist shadow.
- The flat frames settled layout, palette and readability, but cannot show light or gel.

### Shader style picker (December 2026)
- 13 styles rendered live on the same scene ([picker](../art/shader-picker/index.html)).
- **Loved:** Moebius ink hatching, retro dither. **Maybe:** rim gel with inked Minis, three-band toon, rim light everywhere, Gooch, flat low-poly, comic halftone. **Not for us:** realistic PBR, glow shell, cel shading with ink everywhere, matcap clay, painterly.
- Follow-up questions settled section 2b.

### First 3D mood test
- Darkness plus the creepy mood was **too creepy**; the red alarm light **too strong**; overall it read as a basic game-jam prototype.

### 3D look test
- Built: the v7 scene in TypeScript + three.js with the injector, falling piece (stretch, jiggle), melting line clear, fan and iris intakes, countdown bulbs, walking, sleeping and panicked Minis, storm and lightning, amber screens and gauges.
- Measured on the dev machine: 120 fps (the cap) in both gel modes; about 655 draw calls with the glow-shell gel, about 1125 with see-through gel. Draw calls are high because every rivet and Mini part is its own mesh: merge and instance them for the real game, and test on a weak laptop.
- Designer feedback: see section 4.

## 6. Rejected ideas (and why)

| Idea | Why it was dropped |
|---|---|
| Ghost piece (landing preview) | The player should judge the landing |
| Floating signs and sticky notes | Clutter; they float in the frame |
| Doorway on the right, scientist's shadow on the wall | Didn't look good; the scientist becomes a lightning glimpse instead |
| Next piece in a side vial | Outside the eye's path; replaced by the injector above the spawn point |
| White outline for poppable bodies | White is reserved for Minis |
| Dashed or see-through debris | Reads as a landing preview |
| Alarm lights for auto-pop, red room floods | Too strong; the warning lives in the trembling body |
| Glowing Minis, heavy bloom | Confusing; glow is reserved for what matters |
| Green terminal screens | Changed to amber phosphor |
| Interface panels, top bar | Everything must be part of the lab |
| Minimal old-cartoon background | Not chosen; the lab room won |
| Bright lab first | Dusk first; bright is a later escalation idea |
| Minis climbing 2 cells alone (jump, hang, pull up) | Minis only hop 1 cell; taller steps need a living staircase |
| Big-head Minis, limbs, eyes with pupils, a mouth, random variations | The designer kept the simple round blob; the body does the acting |
| Realistic PBR with see-through gel | Not the look; heavy, and fights the cartoon Minis |
| Glow-shell gel with heavy bloom (look test) | Everything glows; replaced by ink and dither with full-colour signals |
| Cel shading with thick ink outlines on everything | Outlines too thick, and no paper or hatching |
| Matcap clay, painterly (Kuwahara) filter | Not chosen in the shader picker |

## 7. Still open
- Raising the rendering quality (section 4), and whether to bring in a concept artist.
- Number of gel colors (7 vs 5); both can be compared in the look test.
- The scientist's lightning glimpse.
- The concept frames and the 3D look test still show the older Mini (smaller, thin outline, soft shading); update them when the Minis are next drawn.
- Ink and dither in play: does hatching or dither crawl distractingly on moving pieces at speed? Is a piece's cell count and egg state readable at 2x pixels? Test in the first build with the real renderer (prototype 1 uses a flat playtest look, see TECH.md).
- **Which ink-and-dither variant** (A to F on the [variants page](../art/shader-picker/ink-dither.html)): not picked yet. The direction is settled; the exact settings will be refined together with the shaders and the scene composition in a later session. Card A (the recipe in section 2b) stands until then.
- The exact 6 to 8 colour palette, and how 7 gel colours map onto it.
- The Minis' outline weight next to the thin ink edges.
- The concept frames and the 3D look test don't show the ink-and-dither look yet.
- Bright lab and full escalation (later).
- Gauge and switch labels must stay readable at a glance in 3D.
- Performance on a weak laptop.
- The look test still has the old Minis, too much bloom and no ink-and-dither filter; it is kept only as the technical base (section 4).
- A proper sound direction (only notes so far).
