# Minis — visual direction

The agreed visual direction for Minis, the evidence behind it, and what is still open.
**December 2026: the look changed twice.** First the dusky mad-scientist lab and the ink-and-dither filter were replaced by a **bright, colourful, cozy toy lab** in soft 3D, after the designer made six new concept images. Then, after the real-time 3D test failed, the game became **2D with a colourful comic-book style** (section 2b). The concept images still set the world, layout and colours, not the rendering. Older directions are kept as history in sections 5 and 6.
Gameplay rules live in [GAME_DESIGN.md](GAME_DESIGN.md).

**Evidence at a glance.** Everything is saved in this project; the artifacts are private copies you can open from claude.ai.

| What | Local files (open in a browser) | Artifact |
|---|---|---|
| **Designer concept images (current target)** | [docs/art/concept/](../art/concept/): `layout better.png`, `render test.png`, `main menu 1.png`, `main menu 2.png`, `layout.png`, `render look.png` | none |
| Long-text font check (Outfit, Lexend, Figtree on the machine) | [docs/art/long-text/index.html](../art/long-text/index.html) | [link](https://claude.ai/artifact/6qu28xgWMKiCUSUDiQ2CKE) |
| **Paper shadow-box test (sticker test 4, current)** | [docs/art/comic-test-4/index.html](../art/comic-test-4/index.html) | [link](https://claude.ai/artifact/8rwEPjScagdPR3sVkkKeP9) |
| Sticker diorama test (comic test 3) | [docs/art/comic-test-3/index.html](../art/comic-test-3/index.html) | [link](https://claude.ai/artifact/B7aruf96kJLbu4sUQPkTRX) |
| Comic look test 2 | [docs/art/comic-test-2/index.html](../art/comic-test-2/index.html) | [link](https://claude.ai/artifact/1sfBB4txXJt2JhL3mQCTfk) |
| Comic look test 1: tank and board | [docs/art/comic-test/index.html](../art/comic-test/index.html) (works offline) | [link](https://claude.ai/artifact/EqL2PfP3jkE5Jh6ZpaVQXL) |
| Mockup of the bright look on the 10×14 board (flat 2D, to scale at 1080p, fit or actual size) | [docs/art/mockup/index.html](../art/mockup/index.html) (works offline) | [link](https://claude.ai/artifact/9vXdJt6G1jWTAusUYKJDG6) |
| Board size comparer (to scale at 1080p; chose 10×14) | [docs/art/board-size/index.html](../art/board-size/index.html) (works offline) | [link](https://claude.ai/artifact/AmwHmCEtZckkfEtrjXRWaU) |
| Concept frames v1 to v7 (old dusk look), with the reviews | [docs/art/concept/review.html](../art/concept/review.html) · drawings [v1.svg](../art/concept/v1.svg) to [v7.svg](../art/concept/v7.svg) · generators `gen.py` to `gen7.py` | [link](https://claude.ai/artifact/FeWAT86JrVTE13o5Bc5SNC) |
| 3D look test (TypeScript + three.js, old look) | source [lookdev/](../../lookdev/) · run `npm --prefix lookdev run dev` | [link](https://claude.ai/artifact/PPP1H1taAv6LD5VbsU8Hhp) |
| First 3D mood test | [docs/art/mood-test/index.html](../art/mood-test/index.html) (loads three.js from the internet) | [link](https://claude.ai/artifact/XeT22WrSAsT96R9gV6QDiE) |
| Reference rounds 1 to 4 | [docs/art/visual-inspiration/](../art/visual-inspiration/) (`index.html`, `picker30.html`, `picker3.html`, `picker4.html`) | [r2](https://claude.ai/artifact/PGM42M3JJBYaF42HW9WAQs) · [r3](https://claude.ai/artifact/SiHfLSyyWWYGD9uxNDDgVs) · [r4](https://claude.ai/artifact/71Rtc1pn4WBtwfFgdTeaRP) |
| Shader style picker (13 styles) | [docs/art/shader-picker/index.html](../art/shader-picker/index.html) | [link](https://claude.ai/artifact/T1NU2kWKYxtakhok8ehyAw) |
| Ink-and-dither variants (old look) | [docs/art/shader-picker/ink-dither.html](../art/shader-picker/ink-dither.html) | [link](https://claude.ai/artifact/CqAn75hFEiKqJ69Lhx4ucq) |

**Which image shows what:**
- `layout better.png`: the reference for **composition and story** (room, tubes, jars, conveyor, labelled pedestal).
- `render test.png`: the reference for **gel and Mini forms** and for low glow.
- `main menu 1/2.png`: the physical START panel idea, now moved onto the tank's pedestal (section 3, Menus).
- `layout.png` and `render look.png`: dusk versions; the dusk mood is no longer wanted.

---

## 1. The direction in one paragraph

A **glass culture tank in a bright, pastel toy lab** on a sunny day that clouds over as the run speeds up, seen from one fixed camera like a small diorama. The world is **drawn in 2D in a colourful comic-book style** (section 2b), with rounded, toy-like shapes: pale powder-blue walls, sage cabinets, cream trim, brass handles, a warm beige floor. The pieces are **colourful jelly**: soft, glossy and squishy, fused into one shape per body, with **amber eggs** glowing inside. **White Minis** with dot eyes and a hair tuft hop on top and get **sucked out by round intakes**, then ride glass tubes into jars on a conveyor. **Everything is part of the lab**: score, gauges, next piece and menus are physical objects. The feeling is **cozy, cute, playful and satisfying**, with a small wink (Minis can still turn to stone). Nobody runs the lab: **the lab runs itself**.

**Cute first, darker later.** We start with the plain cute look because it is easier to make work. Once the game works, we rework it into a **dark but cute** look that is more our own: the darkness is layered over the cute base, not a restart.

## 2. Rules that every screen must follow

1. **Diegetic only.** No interface over the game. Every readout is an object in the lab.
2. **The tank owns the screen:** about 75% of the frame's height, centered. The room never competes with it.
3. **The camera is still during play.**
   - **Wide screens** show more of the lab room to the sides; the tank keeps its size and stays centered. Narrow screens keep the tank's full height.
4. **Reserved colours** (no other element may use them):
   - **White:** Minis only. Props use cream, never pure white.
   - **Amber:** eggs and life (glowing, saturated). Also the score digits, outside the tank.
   - **Cyan:** open intake.
   - **Red-orange:** danger (closing intake, panicked Minis). The exact shade is to tune.
   - **Gel:** cool pastels by default (section 3). Warm pastels come back only if a test shows eggs stay clear.
5. **Readability first:**
   - Eggs must never look like Minis, or like yellow or peach gel.
   - A poppable body must be obvious from anywhere.
   - A closing intake must be noticed from the corner of the eye.
   - The cells inside a fused body must be countable at a glance (see Pieces). No numbers on bodies.
   - The tank's inside is a **lighter aqua that deepens toward the bottom** where the stack is, and every Mini has a soft shadow under it, so white Minis and pastel gel read against it.
   - **The tank has its own inner light**, so when the room dims it becomes the brightest thing on screen. The pedestal's readouts (digits, gauges, bulbs) also keep their own light.
6. **Glow is earned, not default:** only things that matter may glow (eggs, intakes, poppable bodies, score digits). **Minis must not glow.** Gel has a soft inner light and a glossy highlight but **low glow** (2 on a 1 to 5 scale, like `render test.png`).
7. **Soft daylight, not noise:** sun through the window, a desk lamp later in a run, and soft shadows. Props are welcome (section 3) but stay on the shelves and counters, never in front of the tank.

## 2b. The 2D comic look (current, December 2026)
Decided after the real-time 3D render test was judged "terrible" (three 3D attempts in a row looked basic). The camera never moves, so the game is **drawn in 2D**: colourful, with bold comic lines.
- **Style: comic book.** Bold ink outlines, **two or three flat tones plus a crisp glossy highlight** (no soft gradients: they gave the flat mockup its 2005 Flash look), **light hatching only in the deepest shadows**, and a **visible old-comic print texture**.
- **Outlines** are a **darker shade of each object's own colour**; **dark ink only on the Minis**. Widths at 1080p (cells are 51 px): **pieces 4 px, Minis 5 px, background 2 px**.
- **Halftone dots:** where they go (background only, everywhere, or nowhere) is **to test** with a switch.
- **Print texture:** visible on the background, lighter on the board so cells and eggs stay crisp.
- **Background** (room, tank frame, pedestal, props): **same style but quieter**: thinner, lighter lines and softer colours, so the board wins. Drawn by Claude as **vector art in code**, editable; an artist can redo it later.
- **Cells inside a fused body:** **thin seam lines** in the body's darker colour.
- **Minis:** white with a **dark outline a bit thicker than the rest** (5 px), flat two-tone shading, drawn as **vector shapes in code** and animated by squash, stretch and small part moves. (This brings the outline back; the "soft 3D, no outline" Minis are dropped.)
- **Comic signs:** **!** over a panicked Mini, **?** over a Mini that can't find a way, **z** over a sleeping platform Mini (back again), **sparkles** when a Mini is collected and on a poppable body.
- **Motion marks:** a few short ones on key moments (hops, pops, landings).
- **Lettering** (six question rounds, December 2026):
  - **Personality lives in the objects and the big moments**, not in every label. Small labels stay readable.
  - **Big moments and the title placeholder** (title, combo "×3!", GAME OVER, comic signs): **Modak** (Google Fonts, open font licence), with a **comic outline and offset shadow**, every letter **slightly rotated and offset** (uneven, hand-drawn feel). The title uses **a different gel colour per letter**; other moments use one colour.
  - **Motion:** the letters **jiggle like jelly with a subtle squish** when they appear, then settle.
  - **A custom logo** for the title comes later (drawn); Modak stands in until then.
  - **The few labels on the machines are part of the poster look, in the title style (Modak)**, not plain accessibility text: **die-cut stickers** (Modak on a coloured pill with a cream border, slightly rotated, hard shadow) and **lettering curved around the gauges** (like "Pressure" around its dial). Letters are **clearly separated** (still rotated and offset), so they stay readable. (Label-maker tape, lab mono fonts and plain sans labels were tried and dropped: generic, or "a label for accessibility, not cool".)
  - **Machines in a pop-poster style:** thick outlines, hard offset shadows, chunky arcade buttons and levers, gauges with tick marks (round 10 of the lettering session). Halftone shadows: to test in the full frame.
  - **Longer text** (report lines, hints, settings, small readouts): **Outfit** (Google Fonts, open font licence), in **normal case** (not all capitals). Clean and simple on purpose: the stylized machines and the Modak lettering carry the personality.
  - The score keeps its amber 7-segment digits.
  - Tried and not chosen: Lilita One, Baloo 2, Fredoka, Luckiest Guy, Bangers, Chewy, Patrick Hand, Righteous, Russo One, Titan One, Chango, Bowlby One, Gluten, Shrikhand, Rampart One, Bungee Shade, and fourteen Japanese-pop and candy fonts. The designer's read: most "friendly" fonts feel generic, like Comic Sans.
- **Comic test 2 verdict:** the designer liked it more, especially the sticker look of the UI, which led to the sticker diorama below.

### Sticker diorama (December 2026, builds on the comic look)
The game becomes a **handmade sticker diorama**, with a different material for each kind of thing, so material itself tells you what something is. (A papercraft and sticker-book look in general; we never copy a specific game's look, characters or moves.)
- **The world (room, tank, machines, props): layered paper cutouts like a shadow-box** (revised below; the first cardboard version with brown edges and hard shadows was dropped).
- **The pieces: flat glossy vinyl stickers.** Not puffy: flat, with a shiny streak.
- **The Minis: paper sticker cutouts** with a border, the "living" stickers among the cardboard.
- **Borders:** every sticker has a **thick border (8 px at 1080p)** in a **pale tint of its own colour**; edges are **clean cuts** (decided after the sticker test: more readable than the hand-cut look). (A fused body has one border around its whole shape, not one per cell.)
- **Sticker actions for big moments:** the combo sticker **slaps onto the pedestal**; **GAME OVER is a rubber stamp** landing on the glass; **a cleared line peels off** like a sticker strip; a **warning sticker** goes on a closing intake; a **count sticker** goes on each full jar; a **speed-up badge** sticker; **PAUSED** is a big sticker over the tank.
- **Eggs:** little **puffy amber egg stickers** stuck on top of a piece (the only puffy things, so they stand out).
- **Merge:** a **new, bigger sticker slaps down** over both bodies.
- **Falling and landing:** pieces **keep the jelly stretch and squish** (limited: the column always stays clear).
- **Pop:** the body's sticker **tears and peels away**; the egg stickers **burst into Mini cutouts**.
- **Cardboard:** **painted pastel cardboard**, with **brown board showing at the cut edges**; edge thickness medium (3 of 5).
- **Stone:** a dead Mini becomes a **grey cardboard cutout with its eyes still printed**: part of the world now.
- **Sticker test verdict (December 2026):** the designer **likes the UI, the pieces and the Minis**. **The eggs, the stone Mini and the cardboard are temporary**: the cardboard's heavy shadow and brown edges are "not what I meant". Critique outcomes:
  - **Keep as is:** the busy, fully stickered look (borders, shadows and shine on everything); the 8 px tinted borders; **stickers that stretch and squish** (it's part of the charm).
  - **Fix:** egg stickers read as coins (new egg design); the tank frame must contrast with the aqua board (different value or temperature); the tank's back becomes **painted card**, not a flat digital gradient; try a **varied shine** placed by the light (keep the current light feel); give the **Minis' paper border a light tint** and keep every other border visibly tinted, never near-white, so white stays the Minis'; push the **lab-specimen identity into the stickers** (specimen numbers, inventory stamps, jar labels, warning stickers) rather than generic craft props.
  - **Later, for "dark but cute":** stickers can **age**: fade, peel, stain, tear and get taped back together.
- **The world, revised (December 2026):** not brown cardboard. The room, tank, machines and props are **layered paper cutouts, like a shadow-box**: several thin paper layers stacked, each casting a **soft, short, blurred shadow** like paper in daylight. No brown board edges, no hard offset shadows on the world (the UI stickers keep theirs).
- **Lab-specimen stickers to use:** specimen numbers on jars, an inventory stamp on the report, a tiny number tag on each Mini, the batch label on the tank ("Culture 07"), hazard and handling stickers on the machines, and "passed" and "rejected" stamps.
- **Parked:** the egg design and the stone Mini (the current ones are temporary).

- **First test verdict (comic-test):** the outlined pieces work. Open: the Minis need more character in this style and a thinner outline; the machines must match the pieces' style; maybe one outline weight for everything (see ISSUES.md #12).
- Everything in section 3 that is not about 3D rendering still stands (layout, colours, weather escalation, intakes, pedestal, Mini states).

### The soft 3D render (superseded)

- **Soft toy 3D** (like the concept images): rounded, bevelled shapes; matte soft plastic and painted metal for machines; glossy jelly for the gel; baked soft light and ambient occlusion.
- **A light ink touch, to test:** thin ink edges, maybe a little dither or hatching only in shadows, mixed with the soft look. Decided by testing, not now. The full ink-and-dither filter is dropped.
- **Minis are soft 3D too**, no outline (section 3).
- The old ink-and-dither recipe is in section 6 (history).

## 3. Decisions by area

### World and mood
- A **clean, bright lab in daylight**, pastel and cozy. Not dusk, not eerie, not mad science.
- **Big arched window** on the left, looking onto a **soft, blurred garden** (trees and sky that change with the weather).
- **Weather is the escalation** (decided December 2026, replacing "rain that grows"): a run starts in **clear sun**, from the upper left through the window, with **soft-edged beams** on the back wall and soft shadows. As speed rises, **clouds roll in**: the light cools and dims and the **desk lamp switches on**. At high speed, **rain** comes. **No lightning** (maybe distant thunder in the sound later).
- The room is a **shallow diorama**: the wall close behind the tank, props in one layer.
- **Colour strength is a ladder:** pastel room, then stronger jelly, then the strongest colours for the signals.
- Room colours (from the images, to tune): powder-blue walls, sage-green cabinets, cream trim, brass handles, warm beige floor, soft light beams on the wall.
- **Full room** is shown around the tank during play (like `layout better.png`).
- **Props kept:** the plant with tetromino-shaped leaves, the clipboard with piece sketches, shelf jars holding pieces, a jar of eggs (dull, not glowing, so it never reads as live eggs), the small retro TV showing a piece, the desk lamp, books and a coiled tube, little drawers with pieces.

### The tank
- A big rounded glass incubator, **retro 1950s-60s design made soft and toy-like**: blue-grey frame, cream trim, chunky rounded posts, little feet.
- Tank inside: **lighter aqua**, deepening toward the bottom, no grid. Exact shade to pick live in the render test (aqua vs teal slider).
- **Machines:** satin painted, like a toy or an old appliance, small brass accents. **Glass:** barely there, a couple of soft streaks and a faint edge reflection.

### Pieces, bodies and eggs
- **Jelly gel:** soft, glossy, squishy and wobbly, with a soft inner light and a highlight. Each piece type has its own colour.
- **Gel palette, 7 cool pastels for the 7 piece types** (to tune): mint `#8fe0b4`, *a seventh colour replacing teal* (teal sat too close to the aqua tank; candidates periwinkle `#8f9cf5` or deep sky `#5aa3e8`, picked in the render test), sky `#7cc6f2`, blue `#7e9cf0`, lilac `#b39af0`, orchid `#d99ae0`, pink `#ee9cc8`. Colour is only for looks, so close shades are acceptable; edges between bodies must still read.
- **Warm pastels on hold:** yellow `#ffe08a` and peach `#ffb999` were picked in round 4, then put on hold after the critic review. They come back only if a test shows amber eggs stay clearly visible inside them. Signals: egg `#ffc867`, open intake `#5fe0ff`, danger `#ff5a3d`, score digits `#ffb347`.
- A landed body is **one fused soft shape** (like `render test.png`). **No number is shown.** The cells stay readable inside it, for example a **subtle inner light per cell** or faint seams, so the player can count them and see when a body is close to poppable.
- **Poppable:** the gel glows brighter in its own colour, with a strong rim in its own colour.
- **Debris:** solid frosted grey-blue gel with cracks (never dashed or see-through).
- **Stone:** matte grey, rounded, with the Mini's **dot eyes engraved** (it was a Mini).
- **Eggs:** translucent amber shells with a soft glow and a **tiny curled embryo with an eye**. The forming egg is a dim dot.
- **Auto-pop warning:** the body **trembles and its eggs crack** shortly before. No alarm light.

### Minis
**Look**
- **Soft 3D, no outline** (like the images): white body, soft shading. No glow.
- **Body:** a **round blob**, **opaque white**, **two small foot nubs**, no arms, a small **hair tuft** on top. **All identical.** About **0.8 of a cell** wide.
- **Face:** **black dot eyes that never change**, except **closed lines while sleeping** and **x eyes when dying**. **No mouth.** The **body does the acting.**
- **Slightly gross details kept:** **sweat drops** when panicked, **tears** before turning to stone, a **snot bubble** while sleeping. (Drool, burps and the sleep "z" are dropped.)
- **Life shown by colour:** bright white when young, slowly fading to grey.

**Acting (poses and movement)**
- **Calm:** waddles along on its nubs, tuft swaying.
- **Happy** (near an open intake): stretches tall, small bounces.
- **Panicked:** sweat, frantic hopping, tuft standing straight up, plus a **strong red-orange signal** (a tint or a flash on the body) that reads at game size. The exact form is to design (section 7).
- **Tired or old:** flatter and slower, tuft drooping, fading to grey.
- **Climbing:** a quick hop up **one cell**. Never two cells on its own.

**Living staircase**
- A Mini that cannot go any higher **stops and becomes a platform**:
  - First a **brace pose**: squats flat and firm like a cushion, eyes open looking up, tuft flattened.
  - A platform fills **about one cell's height**, so it reads as exactly one step, even while squashed under a Mini.
  - If it stays stuck a long time, it **dozes off** (closed eyes, snot bubble) and is still a platform.
- When a Mini steps onto a platform, the platform **squashes under the weight**, wobbles and holds.
- **Towers are allowed, but every move is one step up.**

**Key moments**
- **Hatching:** the egg bursts like a soap bubble; the Mini plops out, shakes itself and blinks.
- **Collected:** it stretches toward the intake like taffy, gets slurped in with a pop and rides the glass tube down into a jar.
- **Knocked** by a rolling ball or **lifted** by a landing piece: it tumbles or gets squashed flat, with small pale **dizzy stars**.
- **Death (walking Mini):** tears, x eyes, curls into a ball, rolls downhill (knocking others), hardens into stone **with its dot eyes engraved**.
- **Death (platform Mini):** same tears and x eyes, but it hardens **in place**, so the living stair becomes a stone step.

### Intakes and collection
The Minis don't escape: the lab collects them as specimens.
- **Round intakes** high on both sides of the tank, with a funnel mouth, connected to **glass tubes**.
- **Open:** a spinning fan behind cyan light, air swirling in.
- **Closing:** an **iris** closing, danger colour through the shrinking gap. No arrows or symbols. Exact colour later.
- **Countdown:** **3 bulbs** on the frame post under each intake, going out one by one.
- **Collection (from `layout better.png`):** each tube runs down beside the tank into a **jar** on a **conveyor**. A jar fills (10 Minis), gets a lid, rides the conveyor and drops into a **floor hatch**. Just for fun; the score is the exact number.

### The tank as interface
- **Next piece:** an **injector tube** on top of the tank, above the spawn point. The waiting piece sits in its glass bulb; "bloop", it squeezes and spits the piece in.
- **The pedestal under the tank** holds everything else, with engraved labels: **PRESSURE** gauge (fall speed), **SCORE** (amber 7-segment digits), **COMBO** needle gauge with the ×N multiplier next to it, and the **CALM** switch. The combo needle is the **timer**: it falls back as the 2.5 s window drains.
- The digit style can change later; not important now.

### Menus: the pedestal's flip panel
- **One place for every menu: the tank's pedestal.** No separate menu screen, no camera trip across the room.
- The pedestal's front is a **panel that flips** (like the flip lid in `main menu 2.png`):
  - **Menu side** (the lab at rest): a big **START** button, **RECORDS**, the **CALM** switch and settings.
  - **Play side:** the gauges and score above.
  - **Pause side:** the pause menu.
  - **Report side:** the game-over report.
- Pressing START **flips the panel** to the play side and the first piece drops. Pausing flips it to the pause side; resuming flips it back.
- Settings are physical switches and knobs on the panel; each needs a keyboard route.
- **Calm mode switch:** less wobble, less camera motion, softer effects. The 3-flashes-per-second limit applies always.
- Goal: **make this one screen really good** instead of building many.

### Transitions
- **Start:** the panel flips from the menu side to the play side; the first piece drops.
- **Pause:** everything freezes mid-motion; the panel flips to the pause side.
- **Game over:** everything freezes; the panel flips to the report side. The details are to design.

### Movement and effects
- **Squishy everywhere.**
- **Falling piece:** stretches a little while falling, but **never so much that its column is unclear**; it always reads exactly on the grid. Jiggles on rotate and land are **short**. Juice confirms actions; it must never blur the information the player needs.
- **No ghost piece:** the player judges where it lands.
- **Merge:** gels flow together with a squish and a few bubbles (small).
- **Manual pop:** egg cells burst like soap bubbles, Minis tumble out (medium).
- **Line clear:** the cleared line **peels off like a sticker strip** (~1 s); chained clears get faster (1 s, 0.6 s, 0.4 s). (Replaces the old "melt and drip".)

### Sound (notes so far, to design properly later)
- **Squelchy, wet, cute** sounds: pops when eggs hatch and gels merge, a sticker-peel rip for line clears.
- **The lab:** rain at high speed (maybe distant thunder), the intake fans' whirr, the iris clank when an intake closes, the injector's "bloop", the slurp when a Mini is collected, the conveyor and jar clinks, the panel flip.
- **Minis:** tiny squeaks; the platform squash; a sad little sigh before turning to stone. Panicked Minis are audibly frantic.
- The calm mode should also soften alarm-like sounds.

### Tech
- How each of these is built (WebGPU, TSL, baking, performance targets) is in [TECH.md](TECH.md#rendering-playbook).
- **TypeScript + three.js** for the web, fixed camera, 2.5D.
- **Gel material:** looks like jelly but stays opaque (inner glow, light rim, glossy highlight, a medium-strength light in each cell). Real see-through gel nearly doubles draw calls.
- **Minis:** smooth, soft, matte lighting with warm soft shadows.
- **Camera:** straight-on perspective with a narrow lens (20 to 25°), so the grid stays square.
- Anything inside gel must be opaque, or it disappears.

## 4. The rendering quality bar

The 3D look test proved the direction can run in a browser, but **it looks basic**. The concept images set the **direction, not an exact target**: they show what we like, and a simpler real-time version of it is fine. What it needs (none of this is a three.js limit):
1. **Restraint:** low glow, only on what matters. Minis never glow.
2. **Real modelled assets** (Blender): rounded, bevelled, toy-like machines instead of primitive boxes.
3. **Baked soft light, twice:** one bake for the sunny room and one for the cloudy room, blended as the weather changes, plus one small real-time light for the jelly's shine and the Minis' shadows. Real-time sun and lamp light alone would look hard and computer-generated.
4. **Art-directed materials:** soft painted metal and plastic, glass with real reflections, a custom jelly shader.
5. A **light ink touch** (section 2b). Test it early: it is the most likely way to give the look a fingerprint and to keep simple assets from looking cheap.

## 5. Evidence

### Designer concept images (December 2026, current target)
Six images in `docs/art/concept/`. Reviewed together, then settled in a four-round question session:
- **Round 1:** bright pastel day (not dusk), fused jelly bodies, low glow (2 of 5), cozy and cute (1 on a cozy-to-eerie scale of 5), soft 3D with a light ink touch to test.
- **Round 2:** Minis soft 3D with no outline and two foot nubs; sweat, tears and snot bubble kept; death unchanged; nobody runs the lab.
- **Round 3:** the scientist's monitor dropped; all props kept. Defaults taken: tubes, jars and conveyor; rain that grows; full room; labelled pedestal.
- **Round 4:** menus on the tank's pedestal as a flip panel (menu, play, pause, report sides); warm pastels added to the gel; 3 countdown bulbs. Closing intake colour and score digit style left for later.
- Designer's reason for the change: the colourful look is better for the game and easier to do well.

### 2D comic look: three question rounds (December 2026)
- The real-time 3D render (`lookdev-bright/`, milestone 1) was judged "terrible" by the designer. Claude's read: three 3D attempts in a row looked basic; offline-quality light can't be matched in real time by a small team, and the fixed camera makes 3D unnecessary.
- Three rounds settled section 2b: comic book style, thick lines (4/5/2 px), own-colour outlines with dark ink on Minis, flat tones plus gloss, hatching in the deepest shadows, old-comic print, comic signs, a few motion marks, seams for cells, vector background drawn in code, PixiJS.
- Next: a quick still test of the tank and board only, with switches for halftone and print texture.

### Render plan: three question rounds and a review (December 2026)
- Settled before the first real 3D render: everything in sections 2, 3 and 4 marked December 2026 (weather escalation, aqua tank, ladder of colour, materials, camera, shallow diorama).
- The review found: `lookdev/` is three.js 0.170 with WebGL, so the render test gets its own folder on the game's stack; real-time light alone loses the softness, so the soft light is baked twice; teal clashes with aqua; the concept image is an offline render, so the comparison rates "same world?", not prettiness; the draw-call budget needs instancing from day one; the scope is split into milestones. The plan is in issue #3.

### Flat mockup on the 10×14 board (December 2026)
- [docs/art/mockup/](../art/mockup/index.html): one flat 2D frame at 1920×1080.
- Designer: **the layout and sizes work**, but the look is **very flat**, like a 2005 vector (Flash) game.
- So: the size, cell lights, eggs and Mini states read at 1:1. What makes the target look good is real 3D light, soft shadows and jelly materials, which a flat drawing can't show. The next look test must be in real 3D (issue #3).

### Critic review of the new look (December 2026)
A deliberately harsh review. Agreed with the designer:
- **It risks looking generic.** Answer: start cute, then layer a darker side on top once the game works ("dark but cute").
- **The images cheat the board size.** The tank must not become tall and thin; find a proper board proportion (open).
- **Engraved cell counts would be unreadable.** Answer: no numbers at all; the cells stay visible inside fused bodies.
- **three.js won't reach offline-render quality for free.** Answer: the images are a direction; simpler is fine.
- **The light ink touch may save the look.** Agreed; test early.
- Kept as is: the title still works with no experimenter, since the lab and machines carry it.
- To see in play: whether soft, stretching pieces with no ghost piece cause misjudged drops.
- **The five first steps, agreed:** (1) fix the board size and make one mock frame at the real cell size; (2) cool gels only until a test proves warm ones read (the "bold count label" part is replaced by countable cells, no numbers); (3) plan an escalation for the bright look and give panicked Minis a strong signal; (4) keep the squish but limit it; (5) test the light ink touch early.
- Still to check: too many places for the eye (combo needle at the bottom, small bulbs, a moving conveyor at the edges).

### References picked (four rounds of real screenshots)
- Round 1: Tinykin, INSIDE, Slime Rancher, TUNIC.
- Round 2: Little Nightmares II, Death's Door, Portal 2, Subnautica, Psychonauts 2.
- Round 3: Little Nightmares III, Somerville, Hello Neighbor 2, Kena: Bridge of Spirits, Superliminal, Q.U.B.E. 2, Viewfinder, Stray, COCOON, DREDGE, The Gardens Between, Ratchet & Clank: Rift Apart, Hob.
- Round 4 (indie, fixed or side camera): White Shadows, Black The Fall, The Pedestrian, HUMANITY, Lara Croft GO, **Moncage (favorite)**, Bad North, Twelve Minutes, Pode.
- These rounds led to the old dusk direction; the diorama camera and the polished stylized 3D still apply.

### Concept frames (flat vector, seven versions, old look)
- v1 to v7 settled the layout (tank in the centre, injector above, intakes on the sides, gauges on the pedestal) and readability rules. That layout survives in the new images.

### Shader style picker (December 2026)
- 13 styles rendered live on the same scene. Loved then: Moebius ink hatching, retro dither, which became the ink-and-dither look (now dropped). Not chosen then: realistic PBR, glow shell, cel shading with ink everywhere, matcap clay, painterly.

### 3D look tests
- First mood test: too creepy, red alarm light too strong, read as a game-jam prototype.
- Look test: the v7 scene in TypeScript + three.js. 120 fps on the dev machine; about 655 draw calls with the glow-shell gel. Too much bloom and too basic (section 4).

## 6. Rejected ideas (and why)

| Idea | Why it was dropped |
|---|---|
| **Dusky mad-scientist lab** | December 2026: replaced by a bright, colourful, cozy lab; better for the game and easier to do well |
| **Ink-and-dither filter over the whole frame** (6 to 8 colour dusk palette, Bayer dither, hatching, cream paper, 2x pixels; Minis and signals bypassing it) | Went with the dusk look; only a light ink touch is kept, to test |
| **The scientist** (lightning glimpse, laugh, live log monitor above the tank) | The lab runs itself now |
| Storm and lightning growing with speed | Replaced by the weather escalation: sun, clouds, rain; no lightning |
| Rain from the start, growing heavier | Clear sun first; rain only at high speed |
| Deep teal tank inside | Lighter aqua, deepening toward the bottom |
| Teal gel colour | Too close to the aqua tank |
| Real-time 3D (three.js, soft toy render) | Three attempts looked basic; the fixed camera makes 3D unnecessary. Replaced by 2D comic (2b) |
| Soft 3D Minis with no outline | Dark 5 px outline again, in the comic style |
| Soft gradients in 2D | They made the flat mockup look like a 2005 Flash game |
| Amber phosphor terminal for menus and score | Menus are on the pedestal's flip panel; the score is amber digits |
| Lab flythrough at start, camera glide to a shelf of record jars | One screen: everything happens on the pedestal panel |
| Game over with cracked glass, lights out and a falling monitor | Too dark for the new tone; game over is to design on the panel |
| Thick drawn outline and line boil on Minis | Minis are soft 3D with no outline, like the images |
| Drool, burp bubble, sleep "z" | Not kept in the Minis round |
| 5 countdown bulbs | 3, as in the images |
| Ghost piece (landing preview) | The player should judge the landing |
| Floating signs and sticky notes | Clutter; they float in the frame |
| Next piece in a side vial | Outside the eye's path; replaced by the injector above the spawn point |
| White outline for poppable bodies | White is reserved for Minis |
| Dashed or see-through debris | Reads as a landing preview |
| Alarm lights for auto-pop, red room floods | Too strong; the warning lives in the trembling body |
| Glowing Minis, heavy bloom | Confusing; glow is reserved for what matters |
| Interface panels, top bar | Everything must be part of the lab |
| Minis climbing 2 cells alone | Minis only hop 1 cell; taller steps need a living staircase |
| Big-head Minis, arms, eyes with pupils, a mouth, random variations | The designer kept the simple round blob (small foot nubs were added later) |
| Realistic PBR with see-through gel | Heavy, and the gel looks darker |
| Separate cubes for landed bodies | One fused shape per body reads better |

## 7. Still open
- **Board proportion:** 10×14 to start (GAME_DESIGN.md, Board): cells about 51 px and Minis about 41 px at 1080p. At that size the Minis' small details (sweat, snot bubble) are borderline: make them bold enough to read.
- **Showing cells inside a fused body:** inner light per cell, faint seams, or something else; it must make "close to poppable" easy to see.
- **The darker layer:** how to make the cute look "dark but cute" later, once the game works.
- **Escalation:** first answer decided (sun, clouds, rain; the tank stays lit). Check in play that it feels tense enough; machine speed and Mini panic can add to it.
- **Where the eye looks:** combo needle at the bottom, small countdown bulbs, a conveyor moving at the edges. Check that they don't pull focus or get ignored.
- **The light ink touch:** compared live in the render test (off, thin edges, edges plus shadow dither), then decide.
- **Mint against aqua:** check in the render test that mint pieces don't fade into the tank.
- **Warm gels vs eggs:** on hold. Test whether yellow and peach gel keep amber eggs clearly visible before adding them back.
- **Panicked Mini signal:** a strong red-orange tint or flash; design its exact form and check it at game size.
- **Closing intake colour** (soft orange or strong red-orange) and the **score digit style**: later.
- **The flip panel:** its layout per side, the flip animation, and how records are shown on it.
- **Game over:** the moment itself, now on the panel.
- The exact room and gel colours (section 3 values are a start).
- Raising the rendering quality (section 4), and whether to bring in a concept artist.
- Gauge and switch labels must stay readable at a glance in 3D.
- Performance on a weak laptop.
- `lookdev/` and the v1 to v7 frames still show the old look; the concept images replace them as the target.
- A proper sound direction (only notes so far).
