# Minis — visual direction

The agreed visual direction for Minis, the evidence behind it, and what is still open.
Gameplay rules live in [GAME_DESIGN.md](GAME_DESIGN.md); how it is built lives in [TECH.md](TECH.md).

**Where we are (December 2026).** The game is **2D, a layered-paper shadow-box with stickers**: like framed paper art where stacked paper layers and their soft shadows create depth. It replaced, in order: the dusky mad-scientist lab with an ink-and-dither filter, a soft 3D toy lab (three real-time 3D attempts looked basic), a flat comic look, and a cardboard sticker diorama. Their history is in sections 5 and 6.

**Evidence at a glance.** Everything is saved in this project; the artifacts are private copies you can open from claude.ai.

| What | Local files (open in a browser) | Artifact |
|---|---|---|
| **Paper shadow-box test (current target)** | [docs/art/comic-test-4/index.html](../art/comic-test-4/index.html) | [link](https://claude.ai/artifact/8rwEPjScagdPR3sVkkKeP9) |
| Sticker diorama test (cardboard version) | [docs/art/comic-test-3/index.html](../art/comic-test-3/index.html) | [link](https://claude.ai/artifact/B7aruf96kJLbu4sUQPkTRX) |
| Comic look test 2 (poster machines, Modak labels) | [docs/art/comic-test-2/index.html](../art/comic-test-2/index.html) | [link](https://claude.ai/artifact/1sfBB4txXJt2JhL3mQCTfk) |
| Comic look test 1 (tank and board) | [docs/art/comic-test/index.html](../art/comic-test/index.html) | [link](https://claude.ai/artifact/EqL2PfP3jkE5Jh6ZpaVQXL) |
| Long-text font check (Outfit chosen) | [docs/art/long-text/index.html](../art/long-text/index.html) | [link](https://claude.ai/artifact/6qu28xgWMKiCUSUDiQ2CKE) |
| Flat mockup on the 10×14 board | [docs/art/mockup/index.html](../art/mockup/index.html) | [link](https://claude.ai/artifact/9vXdJt6G1jWTAusUYKJDG6) |
| Board size comparer (chose 10×14) | [docs/art/board-size/index.html](../art/board-size/index.html) | [link](https://claude.ai/artifact/AmwHmCEtZckkfEtrjXRWaU) |
| Designer concept images (world, layout, colours) | [docs/art/concept/](../art/concept/): `layout better.png`, `render test.png`, `main menu 1.png`, `main menu 2.png`, `layout.png`, `render look.png` | none |
| Real-time 3D render test (failed, history) | [lookdev-bright/](../art/lookdev-bright/) · `npm --prefix docs/art/lookdev-bright run dev` | none |
| Old dusk look: concept frames v1 to v7, 3D look test, mood test, reference rounds, shader pickers | [docs/art/concept/review.html](../art/concept/review.html), [lookdev/](../art/lookdev/), [docs/art/mood-test/](../art/mood-test/index.html), `docs/art/references/visual-inspiration/` (local only), [docs/art/shader-picker/](../art/shader-picker/index.html) | [frames](https://claude.ai/artifact/FeWAT86JrVTE13o5Bc5SNC) · [look test](https://claude.ai/artifact/PPP1H1taAv6LD5VbsU8Hhp) · [mood](https://claude.ai/artifact/XeT22WrSAsT96R9gV6QDiE) · [r2](https://claude.ai/artifact/PGM42M3JJBYaF42HW9WAQs) · [r3](https://claude.ai/artifact/SiHfLSyyWWYGD9uxNDDgVs) · [r4](https://claude.ai/artifact/71Rtc1pn4WBtwfFgdTeaRP) · [shaders](https://claude.ai/artifact/T1NU2kWKYxtakhok8ehyAw) · [ink-dither](https://claude.ai/artifact/CqAn75hFEiKqJ69Lhx4ucq) |

**The prototype doesn't use this look.** It stays playable next to the real game, also for players, in a very simple minimal one (decided 2026-12-16; [TECH.md](TECH.md), "First step"). Everything below is for the real game's visuals, which come after the first playtests.

**The concept images** still set the world, layout and colour mood (`layout better.png` for composition and story, `render test.png` for piece and Mini forms), not the rendering.

---

## 1. The direction in one paragraph

A **glass culture tank in a bright, pastel lab**, built as a **layered-paper shadow-box**: stacked paper cutouts, each casting a soft, short shadow, like framed paper art. The **pieces are glossy vinyl stickers**, fused into one sticker per body, with **puffy amber egg stickers** on top. The **Minis are paper sticker cutouts**: white, round, with dot eyes, a hair tuft and a dark outline; they hop up stairs and get sucked into round intakes, and the lab collects them as numbered specimens. **Everything is part of the lab**: score, gauges, next piece and menus are paper machines with sticker labels in the bubbly **Modak** lettering. Big moments are **sticker actions**: slaps, stamps and peels. The feeling is **cozy, cute, playful and satisfying**, with a small wink (Minis can turn to stone). Nobody runs the lab: **the lab runs itself**.

**Cute first, darker later.** We start cute because it is easier to make work. Once the game works, a **dark but cute** layer goes on top, not a restart: stickers can **age** (fade, peel, stain, tear, get taped back together).

## 2. Rules that every screen must follow

1. **Diegetic only.** No interface over the game. Every readout is an object in the lab.
2. **The tank owns the screen:** about 75% of the frame's height, centered. The room never competes with it.
3. **The camera is still during play.** Wide screens show more of the room to the sides; the tank keeps its size and stays centered.
4. **Material tells you what something is:** paper layers are the world, vinyl stickers are the pieces, paper sticker cutouts are the Minis, puffy stickers are eggs.
5. **Reserved colours** (no other element may use them):
   - **White:** Minis only. Every sticker border is visibly tinted, never near-white; the Minis' own border is lavender-tinted.
   - **Amber:** eggs and life. Also the score digits, outside the tank.
   - **Cyan:** open intake.
   - **Red-orange:** danger (closing intake, panicked Minis, warning stickers).
   - **Pieces:** cool pastels (section 3).
6. **Readability first:**
   - Eggs must never look like Minis, or like coins.
   - A poppable body must be obvious from anywhere.
   - A closing intake must be noticed from the corner of the eye.
   - The cells inside a body must be countable at a glance. No numbers on bodies.
   - The tank frame contrasts with the aqua inside, so the board is the brightest cool area on screen.
7. **Colour strength is a ladder:** pastel room, stronger pieces, strongest signals.

## 3. Decisions by area

### Materials and depth
- **The world** (room, tank, machines, props): **layered paper cutouts like a shadow-box**. Several thin paper layers stacked, each with a **soft, short, blurred shadow**, like paper in daylight. No brown cardboard edges and no hard offset shadows on the world.
- **The pieces: flat glossy vinyl stickers.** One sticker per body.
- **The Minis: paper sticker cutouts.**
- **Eggs: puffy stickers** (the only puffy things).
- **Sticker borders:** **thick, 8 px at 1080p**, in a **pale tint of the sticker's own colour**, **clean cuts**. A fused body has one border around its whole shape.
- **Sticker shadows:** small and soft on pieces and Minis; UI stickers (labels, combo, warnings) keep a slightly stronger drop.
- **Shine:** one short shine per sticker at its top-left (the light), varied a little in length.
- **Paper texture:** a light print grain over everything. **Halftone dots:** still to decide (section 7).
- The busy, fully stickered look is wanted: borders, shadows and shine on everything.

### Lettering
- **Modak** (Google Fonts, open font licence) for the title placeholder, big moments ("×3!", GAME OVER), comic signs and the few machine labels. Each letter slightly **rotated and offset**, **clearly separated**, with a comic outline and offset shadow. The title uses **a different piece colour per letter**. Letters **jiggle like jelly with a subtle squish** when they appear, then settle.
- Machine labels are **die-cut stickers** or **lettering curved around a gauge** (like "Pressure" around its dial).
- **Outfit** (Google Fonts, open font licence) for longer text: report lines, hints, settings, small readouts. **Normal case**, clean and simple on purpose.
- **A custom drawn logo** for the title comes later.
- The score keeps its **amber 7-segment digits**.

### Comic touches
- **Comic signs:** **!** over a panicked Mini, **?** over a stuck Mini, **z** over a sleeping platform Mini, **sparkles** on a poppable body and when a Mini is collected.
- **Motion marks:** a few short ones on key moments (hops, pops, landings).
- **Lab-specimen stickers** give the game its own identity: specimen numbers on jars, an inventory stamp on the report, a tiny **number tag on each Mini**, the batch label on the tank ("Culture 07"), hazard and handling stickers on the machines ("Live specimens, handle with care", "Do not shake"), and **"passed" and "rejected" stamps**. No generic craft-table props.

### World and mood
- A **clean, bright lab in daylight**, pastel and cozy. Not dusk, not eerie.
- **Weather is the escalation:** a run starts in **clear sun** from a window on the left; as speed rises **clouds roll in**, the light cools and dims and a desk lamp switches on; at high speed **rain** comes. **No lightning.** In the paper world, the light shift tints the paper and softens the shadows. The **tank keeps its own light**, so it becomes the brightest thing as the room dims.
- The room is a **shallow diorama**: the wall close behind the tank, props in one layer. **Its design in paper is still to do** (section 7). Props kept from the concept round: the plant with tetromino-shaped leaves, the clipboard with piece sketches, shelf jars, a jar of eggs (dull, never glowing), the small retro TV, the desk lamp, books and a coiled tube, little drawers.

### The tank
- A big rounded incubator made of **stacked paper layers**: an outer frame, a lighter inner frame, a cream mat, then the board. Brass paper fasteners stand in for rivets.
- **Frame colour** contrasts with the aqua board: **navy** or **dusty rose** (to pick, section 7). Not coral: too close to danger red-orange.
- **Inside:** **painted card** in **lighter aqua bands, deeper toward the bottom**, with soft brush streaks. No grid.
- **Glass:** barely there, a couple of soft streaks.

### Pieces and bodies
- **Seven cool pastels for the seven piece types** (to tune): mint `#8fe0b4`, periwinkle `#8f9cf5` (replaced teal, which sat too close to the aqua tank; used in the tests, **to confirm** against deep sky `#5aa3e8`), sky `#7cc6f2`, blue `#7e9cf0`, lilac `#b39af0`, orchid `#d99ae0`, pink `#ee9cc8`. Colour is only for looks. Warm pastels (yellow, peach) stay on hold: they would fight the amber eggs.
- A landed body is **one sticker** in its piece's colour. **Thin, faint seams** between its cells let the player count them. No numbers.
- **Poppable:** sparkles around the body (exact treatment still open, section 7).
- **Debris:** a grey vinyl sticker with cracks.
- **Merge:** a **new, bigger sticker slaps down** over both bodies.
- **Pop:** the body's sticker **tears and peels away**; the egg stickers **burst into Mini cutouts**.
- **Line clear:** the cleared line **peels off like a sticker strip** (about 0.2 s, then 0.12 and 0.08 in a chain). It never pauses play: the rules have already resolved, and the picture catches up (GAME_DESIGN.md, Resolving a placement).
- **Falling and landing:** pieces **stretch a little while falling and squish on landing**, even as stickers (it's part of the charm), but the column always stays clear and **a squish never covers another piece**: the neighbour gives way a little instead. Jiggles are short. **No ghost piece.**
- **Auto-pop warning:** the body trembles and its eggs crack during the last chance (about 1.5 s, all eggs formed; a click then still pops it). No alarm light.

### Eggs
- **Puffy amber egg stickers** stuck on top of the piece. The forming egg is a dim dot.
- **The current design is temporary:** it reads like a coin. A new design is to do (section 7).

### Minis
**Look**
- A **paper sticker cutout**: a **white, round, slightly pear-shaped body**, a **3 px dark outline**, **lavender shading**, a **lavender-tinted paper border**, two **small foot nubs** tucked under the body, a **hair tuft**. All identical. About **0.8 of a cell** wide (about 41 px at 1080p).
- **Face:** **shiny black dot eyes** that never change, except **closed lines while sleeping** and **x eyes when dying**. **No mouth.** A little **blush** under the eyes. The **body does the acting** (it leans into its moves).
- A tiny **number tag** (specimen number).
- **Slightly gross details:** **sweat drops** when panicked, **tears** before turning to stone, a **snot bubble** while sleeping.
- **Life shown by colour:** bright white when young, fading to grey.
- At 41 px the small details are borderline: draw them bold.

**Acting**
- **Calm:** waddles along, tuft swaying. **Happy** (near an open intake): stretches tall, small bounces.
- **Panicked:** sweat, frantic hops, tuft straight up, a **red-orange tint** on its shading and the **!** sign.
- **Tired or old:** flatter, slower, tuft drooping, fading to grey.
- **Climbing:** a quick hop up **one cell**, never two on its own.

**Living staircase**
- A Mini that cannot go higher **stops and becomes a platform**: it squats flat, eyes looking up, tuft flattened; it fills about one cell's height. If it waits long, it **dozes off** (closed eyes, snot bubble, "z") and is still a platform.
- A Mini stepping on a platform **squashes it**; it wobbles and holds. **Every move is one step up.**

**Key moments**
- **Hatching:** the egg sticker bursts; the Mini pops out, shakes itself and blinks.
- **Collected:** it stretches toward the intake, gets slurped in with a pop and rides a tube into a jar.
- **Knocked** or **lifted:** it tumbles or gets squashed flat, with small pale dizzy stars.
- **Death:** tears, x eyes, then it turns to **stone**. A walking Mini rolls downhill first; a platform Mini hardens in place.
- **Stone:** the **current design (a grey cutout with its eyes still printed) is temporary**. A new design is to do (section 7).

### Intakes and collection
The Minis don't escape: the lab collects them as specimens.
- **Round paper intakes** high on both sides of the tank, connected to tubes.
- **Open:** a **paper pinwheel fan** spinning over cyan.
- **Closing:** **paper iris petals** closing over red-orange, with a red **"!" warning sticker**.
- **Countdown:** **3 bulbs** under each intake, going out one by one.
- **Collection:** each tube runs down beside the tank into a **jar** on a **conveyor**; a full jar (10 Minis) gets a lid and a **count sticker** with its specimen number, rides the conveyor and drops into a floor hatch. Just for fun; the score is the exact number.

### The tank as interface
- **Next piece:** a paper **injector** on top of the tank, above the spawn point, with a clear window. "Bloop", it spits the piece in.
- **The pedestal** under the tank, made of paper layers: the **pressure** gauge (fall speed) and the **combo** gauge, each with its label curved around it; the **score** window with amber digits and a "Score" sticker; the **×N combo sticker** that **slaps on**; the **calm** lever with its sticker; a "passed" stamp. The combo needle is the **timer**: it falls back as the 2.5 s window drains.
- A **"Faster!" speed-up badge** sticker goes on when the speed rises.

### Menus: the pedestal's flip panel
- **One place for every menu: the pedestal.** Its front is a **panel that flips**: **menu side** (big START, RECORDS, calm, settings), **play side** (gauges and score), **pause side**, **report side**.
- START flips to the play side and the first piece drops. Pausing flips to the pause side, with a big **PAUSED sticker** over the tank.
- Settings are physical switches and knobs; each has a keyboard route.
- **Calm mode:** less wobble, softer effects. The 3-flashes-per-second limit applies always.
- Goal: **make this one screen really good**.

### Transitions
- **Start:** the panel flips to the play side; the first piece drops.
- **Pause:** everything freezes; the panel flips; the PAUSED sticker goes on.
- **Game over:** everything freezes; a **GAME OVER rubber stamp** lands on the glass; the panel flips to the report (with its inventory stamp). Details to design.

### Sound (notes so far)
- **Paper and sticker sounds:** slaps, peels, rips, a stamp thud, paper rustle; **squelchy pops** when eggs hatch.
- **The lab:** rain at high speed, the fan's whirr, the iris clank, the injector's "bloop", the slurp, conveyor and jar clinks, the panel flip.
- **Minis:** tiny squeaks, the platform squash, a sad sigh before turning to stone, frantic panic.
- Calm mode softens alarm-like sounds.

### Tech
- 2D with **PixiJS**; how the paper layers, stickers and shadows are drawn is in [TECH.md](TECH.md).

## 4. The quality bar
- The **paper shadow-box test** ([comic-test-4](../art/comic-test-4/index.html)) is the bar: the designer's verdict was "more cool", like framed layered-paper art.
- It is a still image drawn as vector art. The real game must keep that look **in motion**: soft shadows, borders and shine must stay crisp while stickers slap, peel and squish, at 60 fps.
- An artist may redo the room, the logo and the key stickers later.

## 5. Evidence (how we got here)

### December 2026, one long session
1. **Concept images.** The designer made six images of a bright pastel toy lab. A review and four question rounds dropped the dusk and mad-science tone: bright day, fused jelly bodies, cozy and cute, no scientist, menus on a pedestal flip panel.
2. **Critic review.** A harsh review led to: cute first, darker later; a board that isn't tall and thin; no numbers on bodies; images as a direction, not a target.
3. **Board size.** A to-scale comparer settled **10×14** (cells about 51 px at 1080p).
4. **Flat mockup.** Layout and sizes worked; the flat vector look read like a 2005 Flash game.
5. **Real-time 3D render** (three.js 0.187, WebGPU, `docs/art/lookdev-bright/`). Three question rounds and a review planned it; milestone 1 ran at 120 fps, but the designer judged it "terrible". Three 3D attempts in a row had looked basic, and the fixed camera makes 3D unnecessary, so the game became **2D**.
6. **2D comic look.** Three rounds: comic style, own-colour outlines, flat tones with gloss, comic signs; **PixiJS** chosen. Test 1: the outlined pieces worked; Minis and machines didn't.
7. **Lettering.** Twelve rounds. Every "friendly" font felt generic. **Modak** won for big moments and labels (as stickers and curved lettering), **Outfit** for longer text.
8. **Comic test 2** (poster machines, Modak labels, livelier Minis): liked, especially the sticker UI.
9. **Sticker diorama.** Two rounds chose a material per kind of thing. Test 3 (cardboard): the UI, pieces and Minis worked; the eggs, stone and cardboard did not. A ten-card critique: keep the busy stickered look, the thick borders and the stretching; fix the eggs, frame contrast, flat tank back, shine and near-white borders; push the lab-specimen identity.
10. **Paper shadow-box.** The cardboard became layered paper with soft shadows. Test 4 is the current target.

### Older history (dusk look)
- Four rounds of reference screenshots (Moncage the favourite), seven flat concept frames (v1 to v7, which settled the layout still used today: tank in the centre, injector above, intakes on the sides, readouts on the pedestal), a 13-style shader picker (Moebius ink hatching and retro dither loved, which became the ink-and-dither look), a 3D mood test (too creepy) and a 3D look test (too much bloom, too basic).

## 6. Rejected ideas (and why)

| Idea | Why it was dropped |
|---|---|
| Dusky mad-scientist lab | Replaced by a bright, cozy lab; better for the game, easier to do well |
| Ink-and-dither filter over the whole frame | Belonged to the dusk look |
| The scientist (lightning glimpse, laugh, log monitor) | The lab runs itself |
| Storm and lightning; rain from the start | Weather escalation instead: sun, clouds, rain at high speed; no lightning |
| Real-time 3D (three.js soft toy render) | Three attempts looked basic; the fixed camera makes 3D unnecessary |
| Flat vector look with soft gradients | Looked like a 2005 Flash game |
| Jelly material for pieces | Pieces are glossy vinyl stickers now (they still squish) |
| Puffy or paper pieces | Flat glossy vinyl chosen; puffy is kept for eggs only |
| Cardboard with brown cut edges and hard shadows | "Not what I meant": layered paper with soft shadows instead |
| Hand-cut rough sticker edges | Clean cuts read better |
| Soft 3D Minis with no outline | Paper sticker Minis with a dark outline |
| Mixed outline weights (4/5/2 px) | Not needed: pieces have tinted borders, Minis a 3 px outline |
| Melt and drip line clears | Lines peel off like a sticker strip |
| Label-maker tape, lab mono fonts, plain sans labels | Generic; labels are Modak stickers and curved lettering |
| Lilita One, Baloo 2, Fredoka, Bungee, Titan One and about thirty other fonts | Felt generic ("like Comic Sans"); Modak and Outfit chosen |
| Coral tank frame | Too close to the danger red-orange |
| Teal piece colour | Too close to the aqua tank |
| Warm pastel pieces (yellow, peach) | On hold: they fight the amber eggs |
| Deep teal tank inside | Lighter aqua, deeper toward the bottom |
| Amber phosphor terminal; lab flythrough; camera trip to a record shelf | One screen: everything on the pedestal's flip panel |
| Game over with cracked glass and lights out | Too dark for the tone; a GAME OVER stamp instead |
| Ghost piece | The player should judge the landing |
| Numbers on bodies | Cells are counted through faint seams |
| White borders on non-Mini stickers | White is the Minis' alone |
| Interface panels, top bar, floating signs | Everything is part of the lab |
| Minis climbing 2 cells alone | One step at a time; taller steps need a living staircase |
| Big-head Minis, arms, pupils, a mouth, random variations | The simple round blob stays |
| 5 countdown bulbs | 3 |

## 7. Still open
- **Egg design:** the puffy egg sticker reads as a coin. Options explored: a pointier egg with a visible embryo, a growing crack, a blister capsule, a stamped specimen number, eyes peeking before hatching.
- **Stone Mini design:** the grey cutout is temporary. Options explored: a faded, peeling sticker; a carved pebble; a plaster cast; an ink stamp.
- **Frame colour:** navy or dusty rose.
- **Seventh piece colour:** periwinkle (used in the tests) or deep sky.
- **Halftone dots:** on the background, or not at all.
- **The room in paper:** the window, weather light, props, jars and conveyor, all as layered paper. The wall colour (peach in the tests, powder blue in the concept images).
- **Poppable body treatment** beyond sparkles.
- **The flip panel:** the layout of each side and the flip itself.
- **Game over:** the moment and the report.
- **Panicked Mini:** check the red-orange tint reads at 41 px.
- **Where the eye looks:** combo needle at the bottom, small bulbs, a moving conveyor at the edges.
- **Escalation:** check in play that sun-to-rain plus the lit tank feels tense enough.
- **In motion:** soft shadows and sticker borders during slaps, peels and squish, at 60 fps (the motion test, issue #16).
- **The dark-but-cute layer:** ageing stickers, later.
- **A proper sound direction** (only notes so far).
