# Issues

The project's issue list: bugs, tasks and chores, kept here instead of an online tracker.
Design questions ("should X work like Y?") stay in the open-question lists of the design docs; an issue here is something to **do** or **fix**.

**How it works**
- Each issue has a number (`#1`, `#2`, …). Numbers are never reused.
- New issues go at the end of **Open**. Use the template below.
- When an issue is finished, move it to **Done** with the date and the commit that closed it.
- Status: `todo`, `doing`, `blocked` (say on what), `waiting on designer`.
- Type: `bug`, `task`, `chore`, `art`, `tech`.

```
### #N · Short title
- **Type:** task · **Status:** todo · **Opened:** YYYY-MM-DD
- **What:** one or two sentences.
- **Done when:** how we know it's finished.
- **Notes:** links, findings, decisions (newest last).
```

Next number: **#13**

## Open

### #2 · Refine the Minis' animation
- **Type:** art · **Status:** todo · **Opened:** 2026-12-11
- **What:** A design session on the Minis' states and moves (soft 3D, foot nubs, no outline), gel squish, intakes and the new danger signal for panicked Minis.
- **Done when:** the decisions are in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) (and [TECH.md](docs/design/TECH.md) where technical).
- **Notes:** A session card was proposed on 2026-12-11.

### #4 · Build prototype 1: merge, eggs and popping
- **Type:** tech · **Status:** todo · **Opened:** 2026-12-11
- **What:** Set up the stack from [TECH.md](docs/design/TECH.md) at the project root, write `src/core` with tests for pieces, merging, eggs and popping, and draw it in the simple prototype look.
- **Done when:** it answers "is merge + eggs + popping fun on its own?" in a playtest by someone who didn't design it (build plan in [GAME_DESIGN.md](docs/design/GAME_DESIGN.md)).
- **Notes:** Also check whether ink and dither stays readable at 2x pixels on moving pieces (VISUAL_STYLE.md section 7).
  - 2026-12-14: The ink-and-dither check above is moot (look changed). Instead, check in the playtest whether yellow and peach pieces stay distinct from amber eggs.
  - 2026-12-14: Also try board sizes 10×14 (default), 10×12 and 10×16, and check that players can count cells inside merged bodies with no numbers (GAME_DESIGN.md open questions).
  - 2026-12-14: Prototype 1 is now built on **PixiJS** with a simple version of the comic style, so its drawing code can grow into the game (replaces the Canvas 2D paper look).
  - 2026-12-14: Designer: not started yet, wait for the go. The prototype uses a flat, minimal look modelled on the designer's earlier game *Breakout Orbit*, drawn in Canvas 2D (details in [TECH.md](docs/design/TECH.md), "First step"). So the ink-and-dither readability check moves to the first build with the real renderer.

### #5 · Rename the project folder to `minis`
- **Type:** chore · **Status:** waiting on designer · **Opened:** 2026-12-11
- **What:** The folder is still called `tetris`. Rename it to `minis` to match the naming rule in [CLAUDE.md](CLAUDE.md).
- **Done when:** the folder is renamed and a session opened in the new folder works.
- **Notes:** Best done by the designer outside a Claude session, since sessions run inside the folder. Nothing in the project depends on the folder's name.

### #6 · Check and register a domain for the game
- **Type:** chore · **Status:** waiting on designer · **Opened:** 2026-12-11
- **What:** Find a free domain for "Minis: A Tetromino Experiment" (plain `minis` names are taken) and register it.
- **Done when:** a domain is registered, or we decide not to need one yet.
- **Notes:** Claude can check availability but can't buy it.

### #7 · Shrink the repository before pushing to GitHub
- **Type:** chore · **Status:** todo · **Opened:** 2026-12-11
- **What:** The copied skills include a 23 MB `.exe` (`.claude/skills/impeccable/scripts/bin/windows-x64/impeccable.exe`), making the repo about 60 MB.
- **Done when:** before the first push, we've decided whether to keep it, ignore it, or drop that skill.
- **Notes:** Only matters once a GitHub remote is added.

### #8 · Update the concept frames and the look test to the current look
- **Type:** art · **Status:** todo · **Opened:** 2026-12-11
- **What:** The v1 to v7 concept frames and `lookdev/` still show the old dusk look and old Minis.
- **Done when:** decided whether to update them or leave them as history (the game will copy code from `lookdev/`, not its look).
- **Notes:** Listed in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) section 7.
  - 2026-12-14: The designer's six concept images in `docs/art/concept/` are now the target, so the frames are history. `lookdev/` stays as the technical base.

### #9 · Set the sound direction
- **Type:** art · **Status:** todo · **Opened:** 2026-12-11
- **What:** A design session on the game's sound: squelchy organic hatching and merging, the lab (rain, fans, iris clank, injector, slurp, conveyor, panel flip), Mini squeaks and sighs, and calm-mode softening. Every sound is generated in code (TECH.md).
- **Done when:** a sound section in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) replaces the current notes, and TECH.md's audio section is updated if needed.
- **Notes:** The `audio-design` skill in `.claude/skills/` covers buses, ducking and variation.

### #10 · Design the pedestal flip panel
- **Type:** art · **Status:** todo · **Opened:** 2026-12-14
- **What:** Design the one menu screen: the tank pedestal's flip panel with its menu, play, pause and report sides, the flip animation, records and settings, all with keyboard routes.
- **Done when:** the layout of each side and the flip are in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) (section 3, Menus).
- **Notes:** Designer's idea: one screen done well instead of many. See `main menu 2.png` for the flip lid.

### #12 · Quick still test of the 2D comic look
- **Type:** art · **Status:** doing · **Opened:** 2026-12-14
- **What:** A still vector image of the tank and board only (no room), in the comic style of VISUAL_STYLE.md 2b: fused bodies with own-colour outlines, seams, flat tones and gloss, eggs, Minis with dark outlines, comic signs, intakes. Switches for halftone placement and print texture strength.
- **Done when:** the designer has judged it and picked the halftone placement; findings go into VISUAL_STYLE.md 2b.
- **Notes:** In `docs/art/comic-test/`. Not playable, just an image.
  - 2026-12-14: Built and published ([artifact](https://claude.ai/artifact/EqL2PfP3jkE5Jh6ZpaVQXL)). Checked at real size in the browser: halftone (none / background / everywhere) and print (off / light / strong) switches work, no console errors. Waiting on the designer's verdict and the halftone pick. The lettering round comes next.
  - 2026-12-14: Designer's first verdict: **the outlined pieces work**. **The Minis are not interesting this way** and **their outline feels too thick**. **The machines (tank frame, intakes, pedestal) are not in sync** with the rest of the look. To keep in mind, not decided: **maybe one outline weight for everything**. Halftone pick still open.
  - 2026-12-14: **Comic test 2** built ([docs/art/comic-test-2/](docs/art/comic-test-2/index.html), [artifact](https://claude.ai/artifact/1sfBB4txXJt2JhL3mQCTfk)): poster-style machines with hard shadows, bolts and a striped band; Modak stickers and labels curved round the gauges; livelier Minis (pear shape, lean, shiny eyes, blush, lavender shading, a Mini standing on a platform Mini); peach wall. Switches: outline weight (one 3 px / mixed 4-5-2), halftone, print. Checked in the browser at real size, no errors. Designer: liked it more, especially the sticker UI; led to the sticker diorama.
  - 2026-12-14: **Sticker diorama test** (comic test 3) built ([docs/art/comic-test-3/](docs/art/comic-test-3/index.html), [artifact](https://claude.ai/artifact/B7aruf96kJLbu4sUQPkTRX)): painted cardboard with brown cut edges and deep shadows, brass paper fasteners, vinyl sticker pieces with 8 px tinted hand-cut borders and a shine, puffy egg stickers, paper cutout Minis, grey cardboard stone, paper pinwheel fan, warning and speed-up stickers, a curled sticker corner. Switches: rough or clean edges, halftone, print. Checked at real size, no errors. Designer: likes the UI, pieces and Minis; eggs, stone and cardboard temporary; critique verdicts in VISUAL_STYLE.md.
  - 2026-12-14: **Paper shadow-box test** (sticker test 4) built ([docs/art/comic-test-4/](docs/art/comic-test-4/index.html), [artifact](https://claude.ai/artifact/8rwEPjScagdPR3sVkkKeP9)): the tank as stacked paper layers with soft daylight shadows, a painted-card back with soft brush streaks, frame colour switch (navy, dusty rose, cream) for contrast with the aqua board, one varied shine per sticker, lavender-tinted Mini borders, number tags on two Minis, specimen and handling stickers and a PASSED stamp. Eggs and stone unchanged (parked). Checked at real size, no errors. Waiting on the designer.

## Done

### #3 · Refine shaders and scene composition
- **Type:** art · **Opened:** 2026-12-11 · **Closed:** 2026-12-14, in the commit "Switch to a 2D comic look"
- **What:** Build the soft toy 3D look of the concept images, test it with and without a light ink touch (early: agreed after the critic review), and tune the scene's framing, lights, props and colours (warm gels vs amber eggs).
- **Done when:** the decisions are in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) and [TECH.md](docs/design/TECH.md).
- **Notes:** A session card was proposed on 2026-12-11.
  - 2026-12-14: Next: rebuild the 10×14 mockup frame (docs/art/mockup) in real 3D with three.js, since the flat 2D version looked like a 2005 vector game.
  - 2026-12-14: Plan settled (three question rounds and a review; VISUAL_STYLE.md and TECH.md). New folder `lookdev-bright/` on three.js 0.187 + WebGPU + TSL. A still scene of the mockup's content with idle life, no gameplay. Built in **milestones**, with a check-in after each:
    1. Tank, jelly, Minis and light, with a slider for the tank colour (aqua vs teal) and for the seventh gel colour. The look is decided here.
    2. The room and props (shallow diorama, garden window).
    3. The weather slider: sun, clouds (light cools and dims, lamp on), rain; two baked lightmaps blended.
    4. The ink switch (off, thin edges, edges plus shadow dither) and the page: render next to `layout better.png`, fps and draw calls, ratings (overall, jelly, Minis, machines, light and weather, best ink setting) with Copy. The image comparison rates "same world?", not prettiness.
  - 2026-12-14: **Milestone 1 built** in `lookdev-bright/`: fused jelly bodies traced from the board (rounded, bevelled, a light per cell, poppable rim), eggs, falling T, seven Mini states with idle life, a stone, intakes with fan and iris, injector, pedestal with lit digits. Sliders: tank aqua↔teal, light per cell, seventh colour (periwinkle / deep sky), AO and bloom switches. 120 fps, 115 draw calls at 1080p. Placeholder sun and environment light (the two baked lightmaps come in milestone 3). Waiting on the designer's check-in.
  - 2026-12-14: The look changed to bright, pastel, soft 3D (VISUAL_STYLE.md). #1 (ink-and-dither variant) was dropped with it.
  - 2026-12-14: Closed: the designer judged milestone 1 terrible; the game moves to a 2D comic look with PixiJS (#12). `lookdev-bright/` stays as history.

### #11 · Board size and a mock frame at real cell size
- **Type:** art · **Opened:** 2026-12-14 · **Closed:** 2026-12-14, in the commit "Record the flat mockup verdict"
- **What:** Pick a few candidate board sizes (not tall and thin), and for the best one make a mock frame of the tank at the real cell size on a 1080p screen, with fused bodies, eggs, Minis and intakes.
- **Done when:** the frame shows whether cells inside bodies, eggs and Minis read at game size, and the chosen size is written into GAME_DESIGN.md.
- **Notes:** First of the five steps agreed after the critic review (VISUAL_STYLE.md section 5). Prototype 1 (#4) can try the same sizes in play.
  - 2026-12-14: A to-scale comparer ([docs/art/board-size/](docs/art/board-size/index.html)) settled **10×14** to start, with 10×12 and 10×16 as alternatives; written into GAME_DESIGN.md. Still to do: the real mock frame in the soft look at 51 px cells.
  - 2026-12-14: A flat 2D mockup at real size is in [docs/art/mockup/](docs/art/mockup/index.html): fused bodies with a light per cell, eggs, Minis in seven states, intakes, tubes, jars, pedestal. It reads at 1:1. Waiting on the designer's feedback before closing.
  - 2026-12-14: Designer: the mockup works for layout and sizes, but looks very flat (2005 vector style). Closed: size and readability are settled; the soft 3D look moves to #3.

### #1 · Pick the ink-and-dither variant
- **Type:** art · **Opened:** 2026-12-11 · **Closed:** 2026-12-14, in the commit "Switch the look to a bright pastel toy lab"
- **What:** Choose one of variants A to F of the ink-and-dither look.
- **Notes:** Dropped: the full ink-and-dither filter was replaced by a soft toy 3D look; only a light ink touch is kept, to test (#3).
