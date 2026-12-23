# Issues

**Starting a new session? Read [docs/HANDOFF.md](docs/HANDOFF.md) first:** where the work stopped, what the designer wants, and the traps.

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

Next number: **#42**

## Open

### #2 · Refine the Minis' animation
- **Type:** art · **Status:** todo · **Opened:** 2026-12-11
- **What:** A design session on the Minis' states and moves as paper-sticker cutouts (VISUAL_STYLE.md: Minis), the sticker actions (slap, peel, tear, stamp), the piece squish, and the panicked Mini's red-orange signal at 41 px.
- **Done when:** the decisions are in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) (and [TECH.md](docs/design/TECH.md) where technical).
- **Notes:** A session card was proposed on 2026-12-11.

### #4 · Build prototype 1: the falling-block core
- **Type:** tech · **Status:** doing · **Opened:** 2026-12-11
- **What:** Set up the stack from [TECH.md](docs/design/TECH.md) at the project root, write `src/core` with tests for pieces, movement, rotation, line clears and falling bodies, and draw it in the minimal prototype look, with juice. No eggs, no Minis.
- **Done when:** it answers "does the falling-block core feel good?" in a playtest by 3 people who didn't design it (brief in [GAME_DESIGN.md](docs/design/GAME_DESIGN.md)).
- **Notes:** Also check whether ink and dither stays readable at 2x pixels on moving pieces (VISUAL_STYLE.md section 7).
  - 2026-12-14: The ink-and-dither check above is moot (look changed). Instead, check in the playtest whether yellow and peach pieces stay distinct from amber eggs.
  - 2026-12-14: Also try board sizes 10×14 (default), 10×12 and 10×16, and check that players can count cells inside merged bodies with no numbers (GAME_DESIGN.md open questions).
  - 2026-12-14: Prototype 1 is now built on **PixiJS** with a simple version of the comic style, so its drawing code can grow into the game (replaces the Canvas 2D paper look).
  - 2026-12-14: Designer: not started yet, wait for the go.
  - 2026-12-14 (doc pass): current plan in [TECH.md](docs/design/TECH.md), "First step": PixiJS with a **simple version of the sticker look** (vinyl sticker pieces with tinted borders, puffy egg stickers, plain board). The earlier Canvas 2D paper look and the ink-and-dither check are dropped. Warm pastel pieces are on hold, so that check is moot too.
  - 2026-12-16: Designer: **very simple minimal look** like their old game Breakout Orbit, mostly for playtesting; visuals come later. This replaces the simple sticker look ([TECH.md](docs/design/TECH.md), "First step").
  - 2026-12-16: Designer: **wait before building.** Waiting on their picks in [docs/art/prototype-look/](docs/art/prototype-look/index.html) ([artifact](https://claude.ai/artifact/2PBqUNbwgcqeonDZeAA1X1)) and on the questions under "To settle before prototype 1" in GAME_DESIGN.md. The biggest: without Minis the board empties itself.
  - 2026-12-16: Designer: the prototype and the real game **live together, both always playable**: prototype runs ahead with trial rules, two links and a flip key, and players get both ([TECH.md](docs/design/TECH.md), "Two games, always playable"). Follow-ups answered the same day: players only get approved rules, and the flip key changes only the look.
  - 2026-12-16: Designer: the first prototype is **only the falling-block part, without eggs and Minis**; other mechanics come once it works and is juicy. Merge, eggs and popping moved to #17, along with the notes above about eggs and counting cells in merged bodies. Still waiting for the go.
  - 2026-12-16: Designer: no merging in it; motion and squish first, then sounds in the same phase; piece order is random with a fading chance (GAME_DESIGN.md, Pieces).
  - 2026-12-16: Designer: the fade escalates when a shape keeps coming back soon, one shade for all pieces, a short landing grace. Asked again about building: **"Wait, not yet."** The brief with the starting defaults is in GAME_DESIGN.md.
  - 2026-12-16: Designer: create tests as we go for mostly everything: the whole game, each mechanic, how pieces fall and squish (TECH.md, "Tests"). Both automatic checks and test pages, saved runs plus a bot, screenshot tests once the look is approved in play.
  - 2026-12-16: Designer: stop after each of the three steps to play; `/` shows the approved rules in the minimal look until stickers exist. On building: **"Wait, I have more."** Don't start until they say go.
  - 2026-12-16: Designer: tests run on their own from npm, and besides unit tests there are broad logic-only tests that play runs and check they work as expected (TECH.md, "Tests").
  - 2026-12-16: Designer: everything easy to tune from config (speeds, drops, chances, squash and other visual numbers), with a debug panel like Breakout Orbit's, kept for good in the prototype and the game (TECH.md, "Tuning").
  - 2026-12-16: **Grilling finished, shared understanding confirmed.** All answers are in GAME_DESIGN.md and TECH.md: instant rules with the picture catching up, solid falling, sideways turn slides, 2 hidden rows, Z, no hold, speed by lines, and the starting values. The branch is merged into main now and again after each step the designer approves. Designer: **"Write it up, don't build yet."** The only thing missing is the go.
  - 2026-12-16: **Go, but really step by step:** the designer asks for one small piece at a time. **Piece 1 built: an empty board**, nothing selectable, at `/` and `/prototype`, on branch `prototype-1`. Stack, config, lint boundaries and tests are set up. Checked in Chrome and Edge, light, dark and small windows. Waiting for the designer to look; merge into main once approved.
  - 2026-12-16: Piece 1 approved and merged into main. **Piece 2 built: dotted cell lines, the readouts with fake values (`src/app/sample-readouts.ts`, delete when core provides real ones) and a Debug tab that is only a look.** Still nothing selectable. Added the small library `@fontsource/nunito` to bundle the font. Waiting for the designer to look.
  - 2026-12-16: Designer on piece 2: **"Not yet"** to merging.
  - 2026-12-16: The rest of the prototype was planned, independently reviewed, shown as animated cards and **saved at the designer's request: [PLAN.md](docs/design/PLAN.md), 26 features**, which replaces the numbering of "pieces" above. Three rules changed with it: a turn may lift just enough (replaces "never upward"), soft drop tops out at 60 rows a second, a squish never covers a neighbour. Next: feature 1, the seven shapes, when the designer asks.
  - 2026-12-16: Designer: **"Yes, merge"**. The cell lines, readable readouts, plan and rule changes are in main.
  - 2026-12-16: **Feature 1 built:** the seven shapes standing still (`src/core/pieces.ts`, drawn as fused shapes with gaps and seams), as they appear and in a touching pile. Designer: **right, tick it and merge**, and **the next-piece preview becomes fused** like the pieces. They asked to confirm the direction first, so that change and feature 2 wait for their answer.
  - 2026-12-16: The next piece is fused, with cell marks (8729aac). A full Debug panel was started and **the designer stopped it as over-engineered: "Just remove everything. I just want the panel to show, to be there, and we can start adding stuff as we go and as we need it."** It was removed before any commit. Feature 2 is now a panel that opens with one working value (gap between pieces). Waiting for the designer to try both.
  - 2026-12-16: Designer: the panel was hard to see over the board; use Breakout Orbit's padding, colour and slight transparency. Done (TECH.md, "First step"). Its exact transparency failed over our pieces, so ours is 80% solid. Waiting for the designer to look.
  - 2026-12-16: Designer: the gap to the board was double, so it now equals the tab's gap; the menu and slider take Breakout Orbit's style; and **its button and panel animation is now the rule for all the UI**, buttons and pages (TECH.md, "UI motion"). Waiting for the designer to look.
  - 2026-12-16: Designer: **"Yes, merge"**. Feature 2, the fused next piece and the UI motion are in main. Next: feature 3, a piece falls, when the designer asks.
  - 2026-12-16: End of session. Handoff written in [docs/HANDOFF.md](docs/HANDOFF.md). Asked and not answered: "Shall I show you the smallest version of feature 3, a piece falls, before building it?" Feature 3 is not started or approved.
  - 2026-12-17: Designer: **"Yes, show me first"** to seeing the smallest feature 3 as pictures. That approves the pictures only, not building. Also **"Yes, save it"** to an ELI5 recap at the end of replies, now in CLAUDE.md ("Explaining").
  - 2026-12-17: Designer: **"Yes, build these four cards"** (one piece falls, stops at the floor, the example shapes go, the rest waits). Also asked for the ELI5 to have lines between its parts and bigger text, as it read like a book: the rule is updated.
  - 2026-12-17: **Feature 3 built, smallest version:** one T falls a cell every 0.8 s and stops. The example shapes and their test are gone. Also found and fixed: the Debug panel browser test passed with the gap slider broken, because it compared the whole window with the knob in it. Waiting for the designer to try it.
  - 2026-12-17: Designer: **less testing on small features, quicker turns.** Small features now get the logic tests, `npm run check` and one look. The slow checks move to check-ins (CLAUDE.md, "Checking work").
  - 2026-12-17: Designer on feature 3: **"It does feel right."** Ticked, not merged. They wondered about a smooth fall instead of steps: asked with moving pictures, nothing decided.
  - 2026-12-17: Designer: **"let's do the quick glide"**, then a small test where it squishes into each new cell and springs back. They didn't answer about merging, so nothing is merged. The glide is built.
  - 2026-12-17: **Squish trial built** in its own commit, easy to drop: 12% on each step, on a second panel slider. Waiting for the designer to try it.
  - 2026-12-17: Designer: **"I like the squish"**, and the piece should fall again after a second on the floor, to watch without reloading. Built (`src/app/fall-again.ts`, until feature 4).
  - 2026-12-17: Designer asked to test a stretch before each drop, "like a sort of spring". Built as a trial on a third slider. Merging was asked and not answered, so nothing is merged.
  - 2026-12-17: Designer on the stretch: **"I really love this. So let's keep it."** They asked what is next: feature 4, proposed as pictures with "build it?", and merging asked again now that the motion is approved.
  - 2026-12-17: Designer: **"Yes, build it"** to the smallest feature 4 and **"Yes, merge prototype-1 into main"**. The check-in passed (tests, Chrome and Edge, both themes, 375 px to 1080p, 120 fps with 3 to 4 draw calls). Feature 3, the glide, squish and stretch, and the new working rules are in main.
  - 2026-12-17: **Feature 4 built, smallest version:** pieces land and pile up, the seven shapes take turns, and a full board starts again after a second. Waiting for the designer to try it.
  - 2026-12-17: Designer, after watching it stack: a squash when it touches, "so it does feel like it stops on the piece", and new pieces should **fall in from above** instead of just appearing. The touchdown squash is built: 25%, against 12% on a step.
  - 2026-12-17: The fall-in from above is built, picture only: a piece still appears on the top row in the rules. Waiting for the designer to try both.
  - 2026-12-17: Designer: **"just quickly implement the down button"**, with a squash when it reaches the end. Feature 7 built early, and #21 fixed with it.
  - 2026-12-17: Designer: **no landing squash**, "the squash, when the piece goes down, is already the landy squash". Claude had misread them: they meant that **the pieces below react a little**, all of them, to try. The fall-in and the down key "seem to work". The bigger squash is removed.
  - 2026-12-17: **The pile reaction is built as a trial** on a Pile squash slider. Waiting for the designer to try it.
  - 2026-12-17: Designer likes the squashing but it was **"too quick, too sudden, too spiky, not round"**, and very squashed. The curve turned sharply at its deepest point. Now it turns round, is slower (0.24 s a step, 0.36 s landing, on a slider) and smaller (10%, pile 6%). Waiting for the designer to try it.
  - 2026-12-17: Designer: **"landim time of 280 is better. The rest seems to be okay."** Landing time is 280 ms. Features 4 and 7, the softer squash and the pile reaction are approved, not merged. Next: feature 5, proposed as pictures with "build it?" and a separate merge question.
  - 2026-12-17: Designer: **"Yes, build it"** to feature 5, **"Yes, merge prototype-1 into main"**, and "I would like to have the squashing also for the horizontal movement". The check-in passed (tests, Chrome and Edge, both themes, 375 px to 1080p, 120 fps with 8 to 9 draw calls). Features 4 and 7, the fall-in, the pile reaction and the round squash are in main.
  - 2026-12-17: **Feature 5 built:** left and right, with the hold and repeat and a 0.05 s glide.
  - 2026-12-17: **The sideways squash is built,** on a Side squash slider. Waiting for the designer to try both.
  - 2026-12-17: Designer: down plus sideways, and quick left and right, gave **"lots of fast squish and squash"**: make it "more streamlined, smooth". Measured frame by frame, then all the piece's motion became one (`piece-motion.ts`): calm on the move, one squash at the end, eased, never covering a body. Waiting for the designer to try it.
  - 2026-12-17: Designer: better, but a held left or right loses the stretch: **"if you keep pressing, it should stretch more"**, to give the idea of moving. They asked to take it **as a second part, after the bug #22**. Not built.
  - 2026-12-17: Designer: **"Okay, let's go with the stretching."** Built as drawn: up to 20%, behind the piece, while an arrow repeats, on a Held stretch slider. Waiting for the designer to try it.
  - 2026-12-17: Designer: **"yes feels right lets go forward"**. Feature 5, the side squash, the smooth fast moves and the held stretch are approved, not merged. Next: feature 6, turn, proposed as pictures with "build it?" and a separate merge question.
  - 2026-12-17: Designer: **"Yes, build it as we already decided, which is the modern way of Tetris."** No answer on merging, so nothing is merged. Read as our written rule. It is close to the modern one (SRS) but not the same: the same result for about 96% of turns in the air and 70% to 77% on the ground, so that one point is asked again. Feature 6 built.
  - 2026-12-17: The swing and squash of a turn are built. Waiting for the designer to try turning.
  - 2026-12-17: Designer on turning: the place is okay, but **near an edge it pops: "I would like to also squish and do it in a smooth way"**. It now pushes off the edge and squashes. The test failed on 96 of 144 edge turns before.
  - 2026-12-17: The same turns popped beside pieces (36 of 96). Pieces now push a turn like walls do.
  - 2026-12-17: Designer (in Italian): **the Debug text can be smaller, even half, and needn't follow the UI rules**, since it's for debugging. Tab and panel are now half size (9 px), so #19's 18 px no longer covers Debug.
  - 2026-12-17: While trying turning the designer said of the rule **"It's okay where it's placed"**: the written rule (slide, then lift) stays. They are told how it differs from the modern one. Feature 6 waits for their verdict on the smooth edge turns.
  - 2026-12-17: Designer: **the menu is perfect, the button can stay as big as before.** The Debug tab is back to 18 px. Only the panel is half size.
  - 2026-12-17: Designer: turning "feels fine now", but **some Debug slider lines were thicker** (their guess, pixel snapping, was right) and the turn looks too fast. First the sliders: every size in the panel is now whole screen pixels. The test failed in 23 of 25 screen sizes and pixel ratios before.
  - 2026-12-17: Second step: the turn looked very fast next to the squashes ("visually a little bit slow, even if the piece is already turned"). **The picture now takes 0.18 s instead of 0.09 s**, the rules still turn at once, and a piece that locks mid-turn finishes on screen. Waiting for the designer to try it.
  - 2026-12-17: Designer: **"I think it does look good now, so we can go with the next step."** The slower turn is approved at 0.18 s. Next: feature 8, hard drop, proposed as pictures with "build it?" and a separate merge question.
  - 2026-12-17: Designer: the text over the board, **especially the numbers, looked blurry**. They started between two pixels (each number after its label, and every text vertically), and a row in a narrow window was scaled. Now on whole pixels and written at its size. The test failed on all 20 screens before. Hard drop and merging still wait for their answer.
  - 2026-12-17: Designer: **"for now, the next step will be the preview of the next piece, because I think it will be useful."** So hard drop waits, not built. The picture above the board now shows the real next piece.
  - 2026-12-17: Designer on the preview: **"it's okay"**, but it should be **half the size of a real piece** ("right now I think it's a bit random"), and be **injected**: squish a little up just before, then go down and enlarge into the grid. The half size is built.
  - 2026-12-17: **The injection is built,** picture only. It replaces the fall-in from above. Waiting for the designer to try it.
  - 2026-12-17: Designer: **"I like it"**, but the rise made the injection not smooth: rather than going up it should go **down behind the board**, disappear in the padding and appear below it. It now sinks, keeps that speed, and passes behind the padding. Waiting for the designer to try it.
  - 2026-12-17: Designer: done as asked, but **"it does not work as well as I expected. Maybe it was better as you did it before"**, and test one more: smaller while going up, then in behind a higher invisible padding, gone a little longer, then appearing inside. All three are on an Injection test slider. Waiting for their pick.
  - 2026-12-17: Designer on test 1: **"I like the idea"**. Higher, both the jump and the hiding line, gone for longer, and **faded where it goes in and out**, "right now the padding is a line". Built. Tests 2 and 3 stay until they say 1 is the one.
  - 2026-12-17: Designer: **"I think I like it this way"**: test 1 is picked, the other two are deleted. Two changes: no more waiting once the pieces have stabilized, so **it already starts to animate then**, and **the fade starts at the board's top line**, not under the padding. Built.
  - 2026-12-17: Designer: **"Okay, it's mostly fine like this, so no need to work much on this for now, maybe later on."** The preview and the injection are accepted as they are. More polish only if they ask.
  - 2026-12-17: **End of session.** An audit (random keys, logic only) found #23 to #26, none fixed. It also showed that Claude's "you no longer steer it blind, only the first piece of a game still has to" was **wrong** (#25). Waiting on the designer: merging (#27), and hard drop with the wait before a lock (#28). Nothing after bc1a2eb is merged. Handoff rewritten in [docs/HANDOFF.md](docs/HANDOFF.md).

### #6 · Check and register a domain for the game
- **Type:** chore · **Status:** waiting on designer · **Opened:** 2026-12-11
- **What:** Find a free domain for "Minis: A Tetromino Experiment" (plain `minis` names are taken) and register it.
- **Done when:** a domain is registered, or we decide not to need one yet.
- **Notes:** Claude can check availability but can't buy it.

### #9 · Set the sound direction
- **Type:** art · **Status:** todo · **Opened:** 2026-12-11
- **What:** A design session on the game's sound for the paper and sticker world: sticker slaps, peels, rips and stamps, paper rustle, squelchy egg pops, the lab (rain, fan, iris clank, injector, slurp, conveyor, panel flip), Mini squeaks and sighs, and calm-mode softening. Every sound is generated in code (TECH.md).
- **Done when:** a sound section in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) replaces the current notes, and TECH.md's audio section is updated if needed.
- **Notes:** The `audio-design` skill in `.claude/skills/` covers buses, ducking and variation.

### #10 · Design the pedestal flip panel
- **Type:** art · **Status:** todo · **Opened:** 2026-12-14
- **What:** Design the one menu screen: the tank pedestal's flip panel with its menu, play, pause and report sides, the flip animation, records and settings, all with keyboard routes.
- **Done when:** the layout of each side and the flip are in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) (section 3, Menus).
- **Notes:** Designer's idea: one screen done well instead of many. See `main menu 2.png` for the flip lid.
  - 2026-12-14: Design it in the paper shadow-box style: paper layers, Modak sticker labels, Outfit for settings text (see the long-text check in `docs/art/long-text/`).

### #13 · Design the egg sticker
- **Type:** art · **Status:** todo · **Opened:** 2026-12-14
- **What:** The puffy amber egg sticker reads like a coin. Design an egg that reads as an egg at 51 px cells, in the sticker look.
- **Done when:** an egg design is chosen with the designer and written into [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) (Eggs).
- **Notes:** Options already sketched: a pointier egg with a visible embryo, a growing crack, a blister capsule, a stamped specimen number, eyes peeking before hatching. Amber stays reserved for eggs.

### #14 · Design the stone Mini
- **Type:** art · **Status:** todo · **Opened:** 2026-12-14
- **What:** A dead Mini turns to stone and becomes a step. The grey cutout in the tests is temporary.
- **Done when:** a design is chosen and written into [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) (Minis, key moments).
- **Notes:** Options already sketched: a faded, peeling sticker; a carved pebble; a plaster cast; an ink stamp. It must read as solid ground, and as "this was a Mini".

### #15 · The paper room, frame colour and halftone
- **Type:** art · **Status:** todo · **Opened:** 2026-12-14
- **What:** Extend the paper shadow-box from the tank to the whole frame: the room (window and weather light, props, jars and conveyor) as layered paper; pick the wall colour (peach in the tests, powder blue in the concept images), the tank frame colour (navy or dusty rose) and whether to keep halftone dots.
- **Done when:** a full-frame still test is approved and the choices are in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md).
- **Notes:** Start from `docs/art/comic-test-4/`. Keep the tank the calmest, brightest cool area.

### #16 · Sticker actions and squish in motion
- **Type:** tech · **Status:** todo · **Opened:** 2026-12-14
- **What:** A small PixiJS test of the look in motion: a sticker piece falling with stretch and landing squish, a merge slap, a pop tear into Mini cutouts, a line peel, a combo sticker slap, a GAME OVER stamp, with soft shadows and tinted borders.
- **Done when:** it runs at 60 fps at 1080p, the designer has seen it, and findings are in [TECH.md](docs/design/TECH.md) (2D drawing playbook).
- **Notes:** Check every PixiJS API against the pinned version.
  - 2026-12-16: No longer part of prototype 1 (#4), which now uses a minimal look without stickers. Do it when the visual phase starts.

### #17 · Build prototype 2: merge, eggs and popping
- **Type:** tech · **Status:** blocked (on #4) · **Opened:** 2026-12-16
- **What:** Add merging, eggs and popping to the falling-block core as trial rules, with tests.
- **Done when:** it answers "is merge + eggs + popping fun on its own?" in a playtest by someone who didn't design it.
- **Notes:** Split from #4. Settle "To settle before prototype 2" in GAME_DESIGN.md first. Check that players can count cells inside merged bodies with no numbers.
  - 2026-12-16: Designer's rules: an auto-pop leaves nothing (no stand-in stone), and a full body gets a last chance to be popped by hand.

### #18 · Decide when and how the game may be released
- **Type:** chore · **Status:** waiting on designer · **Opened:** 2026-12-16
- **What:** Decide what has to be in the game before anyone but playtesters gets it. Until then, release no playable build.
- **Done when:** the decision is in TECH.md (Platform), after real legal advice if it will be sold.
- **Notes:** The bare falling-block core is close to Tetris. In [Tetris Holding v. Xio Interactive](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.) (D.N.J., 30 May 2012) a look-alike lost on copyright and trade dress; the claimed trade dress included brightly coloured four-block pieces and a playfield higher than wide. Not legal advice. Claude's recommendation: testers only until merging, eggs and Minis are in. Also check the seven-colour sticker pieces and the 10×14 board against this.
  - 2026-12-16: Designer: "Decide later, publish nothing meanwhile."
  - 2026-12-23: Designer: the source code goes public on GitHub. Releasing the game stays open.

### #23 · The moving piece sometimes pops over most of a cell
- **Type:** bug · **Status:** todo · **Opened:** 2026-12-17
- **What:** With fast, mixed keys the piece's picture sometimes jumps more than 0.9 cell in one frame. The rules are right, only the motion breaks.
- **Done when:** the cause is known and a random-key motion test finds no unexplained jump, after being seen failing first.
- **Notes:** Measured by a throwaway script on the motion's numbers, not seen on screen. Cause unknown. `nearestClear` and the turn's morph are only suspects.
  - 2026-12-17: 50 games at 48 ticks a row: **542 of 219,880 frames** (0.25%), 343 of them while turning, 43 over 2 cells. Without the turn keys 133, turn keys only 93, sideways only 1, down only and no keys 0. So it isn't only turning. Faster levels pop too (60 games each: 723 at 24 ticks a row, 552 at 12, 337 at 6).
  - Repro: `seed = 149`, `rnd(n)`: `seed = seed * 16807 % 2147483647; return seed % n`. Level 0, default config, 50 games of 2,200 ticks on that one seed stream. Each tick: if `rnd(7) === 0`, toggle `[ArrowLeft, ArrowRight, ArrowDown, ArrowUp, KeyZ][rnd(5)]` through a real `Keys` (one per game). Then do what `main.ts` does (`StartAgain(60)`), draw at parts 0 and 0.5 with 8.33 ms, and compare `drawnBox` with the frame before. First hit: game 0, tick 297, a T in turn 3.
  - With only the first three keys (`rnd(3)`): game 0, tick 1250, an O jumps 1.26 cells sideways with no input.

### #24 · A piece can overlap the pile while the pile gives
- **Type:** bug · **Status:** todo · **Opened:** 2026-12-17
- **What:** While the pile squashes under a landing, the piece can be drawn over a body in it. This breaks "a squish never covers a neighbour".
- **Done when:** the motion tests also check the frames where `press > 0`, turning ones included, seen failing first.
- **Notes:** The safety tests in `tests/unit/piece-motion.test.ts` skip those frames (`drawn.press > 0`), which is why they pass.
  - 2026-12-17: The audit of #23 compared boxes: **72 of 58,359** pressing frames overlap by over 0.02 cell, 4 by over 0.1. 13,596 more frames, turning while pressing, weren't measured. None with Pile squash at 0. Not seen on screen.

### #25 · Some pieces still start out of sight, steered blind
- **Type:** bug · **Status:** todo · **Opened:** 2026-12-17
- **What:** When a lock comes with little warning, the next piece obeys the keys before it shows, for up to 0.23 s at level 0 with the default sliders.
- **Done when:** no piece after a game's first can be steered unseen, or the designer accepts it.
- **Notes:** Claude told the designer only a game's first piece still did this. **That was wrong.**
  - 2026-12-17: 19 of 796 pieces at 48 ticks a row (2.4%), 31 of 1,335 at 24, none at 12 and 6 (no time to wind up there). Nearly always the piece before had under 0.3 s on the ground. With only turn keys pressed it was 52 of 225.
  - With Injection time at 0 the unseen part grows to 0.4 s.
  - A hard drop gives no warning at all, so **every hard drop would cause this** (#28). A shorter wait before the lock (feature 9) squeezes the 0.44 s wind-up too.
  - The designer on the injection: "mostly fine like this, so no need to work much on this for now, maybe later on".

### #26 · Injection time at 0 can give not-a-number for a frame
- **Type:** bug · **Status:** todo · **Opened:** 2026-12-17
- **What:** At the bottom of the Injection time slider, `Injection.draw` returns NaN for position and size on a frame that falls exactly as the piece starts to come out.
- **Done when:** every value it returns is a number at both ends of the slider, with a test seen failing first.
- **Notes:** `src/render/motion/piece/injection.ts`: `out = (ms - leftAbove) / entryTime(...)` is 0/0.
  - 2026-12-17: Reproduced: a new game, `enterTime` 0, `part` 0, tick 24. None at `part` 0.001 or at 10 ms. The default (170) is safe. Not seen on screen.

### #28 · Hard drop, and the wait before a lock
- **Type:** task · **Status:** waiting on designer · **Opened:** 2026-12-17
- **What:** Two next steps were left open: feature 8, hard drop, and whether to cut the 0.8 s wait before a lock (feature 9's grace is 0.4 s).
- **Done when:** the designer says what to build and when, or sets them aside for good.
- **Notes:** The hard drop card was never answered. Then they chose the preview: "for now, the next step will be the preview of the next piece". Not approved, not built.
  - The card proposed: lock at once, also on the ground; a 0.03 to 0.08 s stretched streak, then the round squash and the pile gives; a held Space drops one piece; it works while a piece comes in; a new drop hurries the last picture; no shake, particles or sound. Near a full board the new piece would meet the one still dropping in 1.6% of drops.
  - New since the card: the injection needs warning of the lock (#25), so the card must say what happens to it.
  - 2026-12-18: **hard drop built** (PLAN.md feature 8), so only the wait before a lock stays open here. A hard drop no longer leaves the next piece steered unseen (#25): it shows 70 ms after the drop.
  - On the wait, the designer said "there should be not much more waiting after the pieces have stabilized" (the injection now starts early). Claude offered a shorter lock wait, not answered.

### #29 · Tidy the motion and slider wiring
- **Type:** chore · **Status:** todo · **Opened:** 2026-12-17
- **What:** `src/render/motion/piece/piece-motion.ts` is 540 lines, and `src/app/main.ts` has one near-copy setter for each of the ten Debug sliders.
- **Done when:** the file is split by job and one setter serves the sliders, with the same picture and all tests passing. (2026-12-22: the setters are done, in `app/debug-rows.ts`; `piece-motion.ts` is still 534 lines.)
- **Notes:** No change of behaviour. Best before more sliders or motion are added.

### #30 · Two outdated lines in CLAUDE.md
- **Type:** chore · **Status:** waiting on designer · **Opened:** 2026-12-17
- **What:** "shows up in the debug panel by itself" isn't true (a slider is added when one is needed), and `test:browser` takes about 36 s, not "about 10 s".
- **Done when:** the designer agrees to new wording and both lines are changed.
- **Notes:** Left as they are: Claude said it would ask before rewording the first.

### #31 · Better way for cleared pieces to disappear
- **Type:** task · **Status:** todo · **Opened:** 2026-12-18
- **What:** The designer still doesn't like how the squares of a full line swell and vanish. To do after the squash is right for single lines, several lines and attached pieces.
- **Done when:** they approve the new way.
- **Notes:** 2026-12-21: reworked a lot (see PLAN.md feature 11): squares pop from the landed piece outward, turning in place, separating together from their piece, with a shrinking copy under the cut. Waiting for the designer to say it is right. 2026-12-21 (end of session): also done since: the fall after a clear grows with the square root of the rows, pieces still falling finish at hard-drop speed when the next piece locks, a piece that enters on its line squashes only after it is all in. Test boards: `?test` on the dev server (R next, T restart).

### #33 · Attached pieces squashing in a line clear
- **Type:** task · **Status:** todo · **Opened:** 2026-12-18
- **What:** A piece with one part in a full line and more above it: its foot is pushed sideways and joins the rest with a short slanted step. The designer "still" doesn't like it. Tried and rejected: the pieces above riding down, a stretch reaching high up the piece, a round bulge. They liked: flat sides, centred on the line, pushed outward only. A screenshot with a drawn line works well with them.
- **Done when:** they approve how it looks.
- **Notes:** The bend's height is the "Clear bend" slider. Single separate pieces are right already. 2026-12-21: the bend was replaced: only the landed piece squashes, and the pieces standing on the line hop. The designer says the corners work now. Waiting for their word to close.

### #34 · Share the motion code: one squash, one fall, one fade
- **Type:** tech · **Status:** doing · **Opened:** 2026-12-21
- **What:** The same motion (squash, fall, fade, ease) is written again in the landing, the hard drop, each stage of a line clear, the entry and the pile's reaction, so a fix in one place leaves the others. Build a few shared blocks, with parameters where the cases differ, and move each situation to them on a separate branch, one at a time.
- **Done when:** each block exists once, every situation uses it, the golden tests still pass unchanged (or a changed snapshot is named and approved), and the designer says it feels the same.
- **Notes:** 2026-12-21: step 0 done on `prototype-1`: `tests/unit/motion-golden.test.ts` plays 15 scenes (the test setups, hard drops early and late, a clear, a chain, natural falls) through the motion code and pins every drawn number in a snapshot; it also checks all numbers are real and everything ends at rest. Seen failing with a fall curve, a landing curve and the settling curve changed. The refactor itself is not started; it goes on its own branch. 2026-12-21: the gaps the review found are closed (28 scenes; keys, reduced motion, other sampling and frame times, extreme settings); plan corrected in REFACTOR_MOTION.md.
  - 2026-12-22: steps 1 to 8 done and merged into `main` (the designer approved each merge): curves, squash, fall, gives, timeline, `line-clear.ts` split in three, the motion files in four folders (`curves/`, `fall/`, `piece/`, `clear/`), and `main.ts` split (`debug-rows.ts`, `test-mode.ts`, `motion-set.ts`, `game-scene.ts`; 523 to 274 lines). Every step: golden scenes unchanged, full-precision numbers identical, and from 8.3 on 724 fixed-time screenshots identical (one-off script, not kept; it does not reach the settling wiring). Left: the designer says it feels the same, then close. Optional later: `emptyGame` and the loop out of `main.ts`.

### #39 · The restart after game over cuts the last animation short
- **Type:** bug · **Status:** todo · **Opened:** 2026-12-22
- **What:** When the last piece ends the game (a full column, or the last clear on a stuck board), the game stops at once but its animation is still playing, and the restart comes one second after the lock, so it looks frozen and then restarts. Seen on `?test=tall-stub` (board 5) after several hard drops. Also on `refactor-motion`; not from the refactor.
- **Done when:** the last clear finishes before the restart wait starts.
- **Notes:** A fix was tried on the branch `step6-parked` (`StartAgain` takes a `busy` flag, `LineClear.playing`, a unit test), never tried in a browser. The branch was deleted on 2026-12-23 (designer: not needed), so the fix has to be written again. The last drop's own landing squash is not covered.

### #41 · Keep the fixed-time screenshot check?
- **Type:** task · **Status:** waiting on designer · **Opened:** 2026-12-22
- **What:** For step 8.3 of #34 a one-off script (`tmp-shots.mjs`, git-excluded, outside the repo's history) took 724 screenshots with the game's clock frozen (test boards, hard drops, early drops, soft drop, Space tapping, slide, spin, pause, R, T, dark, reduced motion, a small window, the normal game). It caught a deliberate change (191 of 472 pictures) and repeats byte for byte. It would also guard later changes to `main.ts` and `game-scene.ts`, which no unit test can reach.
- **Done when:** the designer decides: keep it as a real check (a script in `tests/`, run at check-ins, with the baselines stored or rebuilt from a chosen commit) or drop it.
- **Notes:** It takes about 2.5 minutes, so it belongs at check-ins, not on every small feature. It does not reach the settling wiring or a single instant hard drop (see HANDOFF.md, section 7). Baselines were saved in `shots-a2`, `shots-soft-a` and `shots-tap-a` on the Desktop.

## Done

### #5 · Rename the project folder to `minis`
- **Type:** chore · **Status:** done · **Opened:** 2026-12-11 · **Closed:** 2026-12-23
- **What:** The folder is still called `tetris`. Rename it to `minis` to match the naming rule in [CLAUDE.md](CLAUDE.md).
- **Done when:** the folder is renamed and a session opened in the new folder works.
- **Notes:** Best done by the designer outside a Claude session, since sessions run inside the folder. Nothing in the project depends on the folder's name. 2026-12-23: the folder is now `Documents/Claude/Workspace/minis` (the designer's request), and the Claude session was moved there.

### #7 · Shrink the repository before pushing to GitHub
- **Type:** chore · **Status:** done · **Opened:** 2026-12-11 · **Closed:** 2026-12-23
- **What:** The copied skills include a 23 MB `.exe` (`.claude/skills/impeccable/scripts/bin/windows-x64/impeccable.exe`), making the repo about 60 MB.
- **Done when:** before the first push, we've decided whether to keep it, ignore it, or drop that skill.
- **Notes:** The designer wants a public repository and the copied skills are not theirs: all of `.claude/skills/` was removed from the whole history and is now ignored (it stays on this PC). Every commit hash changed; the hashes in the docs were updated.

### #40 · Browser test for falling pieces dropped
- **Type:** chore · **Status:** done · **Opened:** 2026-12-22 · **Closed:** 2026-12-22
- **What:** `tests/browser/falling.test.ts` described an older game (fixed piece order, no glide, lock delay or entry animation) and its 4 tests failed. The designer chose to drop it: the unit tests cover the rules. 67 browser tests in 5 files pass.
- **Notes:** The Debug panel's position and slider list at small windows were left as they are, as it is a debug tool only (designer, 2026-12-22).

### #38 · Bits, dip and rising cells on the chain board (board 9)
- **Type:** bug · **Status:** done · **Opened:** 2026-12-22 · **Closed:** 2026-12-22
- **What:** On `?test=chain` after the hard drop the floating square dipped, a dot and bar hung in the hole, and cut cells rose. **Cause: the test board.** Cutting a cell out of the left L left one piece of three cells that do not touch (the pair on the floor and the cell above the hole), and the game treated it as one piece.
- **Fix:** the chain board now has two pieces there, a pair and a single cell. A test checks it. Six golden scenes on the chain board changed on purpose (the board changed); nothing else did.
- **Notes:** Two attempts to change the clear's ghost copy were reverted (they changed other boards). A test now checks every piece of all 17 boards is connected. Only "two lines apart" (`split`) had the same fault; it is split into two pieces too, and its 12 golden scenes changed on purpose.

### #37 · A landing's squash is cut short when the next piece lands soon after
- **Type:** bug · **Status:** done · **Opened:** 2026-12-22 · **Closed:** 2026-12-22
- **What:** The designer sees the pieces sometimes squash "very fast", mostly after a hard drop, sometimes after a normal one. Logic-only check (random play, about 950,000 frames): the pile's press falls by more than 30% in one frame 43 times, always within 40 ticks (about 0.67 s) of a lock. So when a new piece locks while the last landing's squash is still running, that squash is dropped at once instead of easing out. It is older than the refactor.
- **Fix:** `release.ts` keeps what each body showed on the frame before and fades it over `pressRelease` (150 ms, in `config/motion`) when one more piece lands; 0 turns it off. In the real game, 5 rounds of quick hard drops: 22 snaps of more than 0.02 in one frame before (the worst 0.10 to 0), none after (the worst 0.012).
- **Notes:** Not proved to be the only cause of what the designer saw.

### #36 · A piece landed on a floating one made it dip down and come back
- **Type:** bug · **Status:** done · **Opened:** 2026-12-22 · **Closed:** 2026-12-22
- **What:** The designer: hard drop on a floating piece (the test boards have them) and the floating pieces went briefly down, then back up. In `reaction.ts` a body with only air under it took its free room (rows of air) as how far it sinks, so it dipped by up to that many rows as the press came and went. Seen in the bridge scene as `2:0.06`, a sink of 2 rows.
- **Fix:** a body with nothing to stand on sinks 0; it still squashes, and what is on it sinks only by that squash. Tests in `reaction.test.ts` (one failed before); the bridge golden scene changed on purpose.

### #35 · After a hard drop that clears a line, the pile under it stood still
- **Type:** bug · **Status:** done · **Opened:** 2026-12-22 · **Closed:** 2026-12-22
- **What:** The designer found that after a hard drop the piece below did not squash, while a normal drop squashes it a little. A hard drop that completes a line only drew the rush down (70 ms, no press); the press on the pile was then given `sinceMs = -1` in `line-clear.ts`, so it never came. A hard drop that clears nothing was fine (checked in the preview).
- **Fix:** the press starts at the landing, as for any landing. A test fails with the old code (`line-clear.test.ts`). 18 golden scenes changed on purpose, in the `press` numbers only.

### #32 · Line-clear tests were out of date
- **Type:** task · **Status:** done · **Opened:** 2026-12-18 · **Closed:** 2026-12-18
- **What:** The designer asked to skip tests while tuning; they were brought up to date at the end of the session, with the work committed.

### #27 · Merge the work since bc1a2eb into main
- **Type:** chore · **Opened:** 2026-12-17 · **Closed:** 2026-12-18
- **What:** Features 5 and 6, their motion, the sharp text, the next piece and the injection are only on `prototype-1` (25 commits up to 827e6ff, plus the end-of-session docs).
- **Done when:** the designer says yes to this merge, the check-in passes and `main` has it.
- **Notes:** Liking the work wasn't a yes to merge, and neither was the end-of-session cleanup. Tell them about #23 to #26 when asking.
  - 2026-12-18: Designer: **"you can merge what we have done"**. Check-in passed (2031 tests, 71 browser tests, both links, both themes, 500x700 and 1080p, 121 fps; draw calls not counted). Told about #23 to #26 before.

### #22 · A second touchdown doesn't squash what's below
- **Type:** bug · **Opened:** 2026-12-17 · **Closed:** 2026-12-17, in 2af4fd2 "Every touchdown presses on what's below"
- **What:** Reported as "a zeta piece falls down on the bottom, but the upper part touches something, it does not squash". When a piece touches down, slides off and lands again, the pieces under the second landing don't give. The piece itself still squashes.
- **Done when:** every touchdown squashes what is under it, with a test seen failing first.
- **Notes:** Came in with c313377: `PieceMotion.pressed` keeps the first landing's cells until the piece locks.
  - 2026-12-17: Reproduced in a logic-only script with random keys: the pile stayed still on 1129 of 1373 later touchdowns. Clearing `pressed` at each drop, tried on a throwaway copy only, brought that to 94, and the motion's safety test still passed. The other 94, and 132 of 4645 first touchdowns, are not explained yet.
  - 2026-12-17: A piece touched only at the side never reacts: not built yet (PLAN.md feature 19). Asked the designer which of the two they saw. They asked to be answered before anything else, so the code is untouched.
  - 2026-12-17: Designer: **"Yeah, fix it, of course."** Fixed: each touchdown presses again. The tests failed on the bug (0% on the Z case, 240 stiff random landings) and pass now. The unexplained rest is explained: over 1,500 random games 0 of 14,614 landings where the piece stayed were stiff, and all 812 stiff ones slid during the landing, when the pile lets go by design. A touch only at the side still waits for feature 19.

### #21 · The Debug panel can steal the game's keys
- **Type:** bug · **Opened:** 2026-12-16 · **Closed:** 2026-12-17, in d69a1c5 "The down key: soft drop"
- **What:** After a mouse click the Debug tab keeps focus, so Space closes the panel. After a click on the slider's name the slider has focus, so the arrow keys move it. Reproduced in Chrome and Edge. Harmless until the game has keys.
- **Done when:** after any mouse use of the panel the keys go to the game, with a browser test seen failing first. Needed by PLAN.md feature 5.
- **Notes:** dragging the slider already gives the keys back.
  - 2026-12-17: Fixed with the first key, down. A mouse click on the tab or a name gives the keys back to the game. `tests/browser/down-key.test.ts` failed on the tab and the name before the fix, in Chrome and Edge.

### #20 · The board's shadow disappears after a graphics reset
- **Type:** bug · **Opened:** 2026-12-16 · **Closed:** 2026-12-16, in the commit "Keep the shadow after a graphics reset"
- **What:** When the browser loses and restores the WebGL context (driver reset, GPU switch, sometimes after sleep), the board comes back without its shadow until the window is resized. The shadow is a texture generated at run time, so PixiJS has no source to restore it from.
- **Done when:** the board looks the same after a forced lose and restore, and a test guards it. The same rule covers every later cached texture (bodies, glyphs).
- **Notes:** Reproduced in the preview with `WEBGL_lose_context`; a resize brings the shadow back. Likely fix: redraw on the context-restored event. Found through the `pixijs-rendering` skill in gamedev-skills/awesome-gamedev-agent-skills (not copied yet).
  - 2026-12-16: Designer: fix it with a test. The app now redraws on `webglcontextrestored`. `tests/browser/graphics-reset.test.ts` (`npm run test:browser`) failed all 12 cases without the fix and passes with it: Chrome and Edge, both themes, both links, and a resize during the reset.

### #19 · Readouts and Debug tab are too small and too faint
- **Type:** bug · **Opened:** 2026-12-16 · **Closed:** 2026-12-16, in the commit "Readable readouts and Debug tab"
- **What:** Checked against the `game-ui-ux` skill: label contrast is 2.71:1 on the light page and 2.94:1 on the Debug tab (4.39:1 in dark), where 4.5:1 is the minimum. Text is 13 px (tab 11 px) at 1080p, where 18 px is recommended for PC.
- **Done when:** every text passes 4.5:1 in both themes, the sizes are agreed with the designer, and a test checks both.
- **Notes:** The colours and sizes came from Breakout Orbit and the mockup, so changing them changes the look the designer picked: show before and after first. `#636050` (light) and `#a5a18e` (dark) pass on both the page and the tab. Best fixed before the cell lines and readouts are merged.
  - 2026-12-16: The designer saw real before and after screenshots and picked **C, stronger and bigger**. Applied: 18 px and the two colours above, pixel for pixel what was shown. `tests/unit/readability.test.ts` failed 5 checks on the old values and passes now.

### #12 · Quick still test of the 2D comic look
- **Type:** art · **Opened:** 2026-12-14 · **Closed:** 2026-12-14, in the commit "Documentation pass: paper shadow-box sticker look"
- **What:** A still vector image of the tank and board only (no room), in the comic style of VISUAL_STYLE.md 2b: fused bodies with own-colour outlines, seams, flat tones and gloss, eggs, Minis with dark outlines, comic signs, intakes. Switches for halftone placement and print texture strength.
- **Done when:** the designer has judged it and picked the halftone placement; findings go into VISUAL_STYLE.md 2b.
- **Notes:** In `docs/art/comic-test/`. Not playable, just an image.
  - 2026-12-14: Built and published ([artifact](https://claude.ai/artifact/EqL2PfP3jkE5Jh6ZpaVQXL)). Checked at real size in the browser: halftone (none / background / everywhere) and print (off / light / strong) switches work, no console errors. Waiting on the designer's verdict and the halftone pick. The lettering round comes next.
  - 2026-12-14: Designer's first verdict: **the outlined pieces work**. **The Minis are not interesting this way** and **their outline feels too thick**. **The machines (tank frame, intakes, pedestal) are not in sync** with the rest of the look. To keep in mind, not decided: **maybe one outline weight for everything**. Halftone pick still open.
  - 2026-12-14: **Comic test 2** built ([docs/art/comic-test-2/](docs/art/comic-test-2/index.html), [artifact](https://claude.ai/artifact/1sfBB4txXJt2JhL3mQCTfk)): poster-style machines with hard shadows, bolts and a striped band; Modak stickers and labels curved round the gauges; livelier Minis (pear shape, lean, shiny eyes, blush, lavender shading, a Mini standing on a platform Mini); peach wall. Switches: outline weight (one 3 px / mixed 4-5-2), halftone, print. Checked in the browser at real size, no errors. Designer: liked it more, especially the sticker UI; led to the sticker diorama.
  - 2026-12-14: **Sticker diorama test** (comic test 3) built ([docs/art/comic-test-3/](docs/art/comic-test-3/index.html), [artifact](https://claude.ai/artifact/B7aruf96kJLbu4sUQPkTRX)): painted cardboard with brown cut edges and deep shadows, brass paper fasteners, vinyl sticker pieces with 8 px tinted hand-cut borders and a shine, puffy egg stickers, paper cutout Minis, grey cardboard stone, paper pinwheel fan, warning and speed-up stickers, a curled sticker corner. Switches: rough or clean edges, halftone, print. Checked at real size, no errors. Designer: likes the UI, pieces and Minis; eggs, stone and cardboard temporary; critique verdicts in VISUAL_STYLE.md.
  - 2026-12-14: **Paper shadow-box test** (sticker test 4) built ([docs/art/comic-test-4/](docs/art/comic-test-4/index.html), [artifact](https://claude.ai/artifact/8rwEPjScagdPR3sVkkKeP9)): the tank as stacked paper layers with soft daylight shadows, a painted-card back with soft brush streaks, frame colour switch (navy, dusty rose, cream) for contrast with the aqua board, one varied shine per sticker, lavender-tinted Mini borders, number tags on two Minis, specimen and handling stickers and a PASSED stamp. Eggs and stone unchanged (parked). Checked at real size, no errors. Waiting on the designer.
  - 2026-12-14: Designer: "more cool", like framed layered-paper art. **Test 4 is the target.** Closed; what's left moved to #13 (eggs), #14 (stone Mini), #15 (paper room, frame colour, halftone) and #16 (sticker actions in motion).

### #8 · Update the concept frames and the look test to the current look
- **Type:** art · **Opened:** 2026-12-11 · **Closed:** 2026-12-14, in the commit "Documentation pass: paper shadow-box sticker look"
- **What:** The v1 to v7 concept frames and `lookdev/` still show the old dusk look and old Minis.
- **Done when:** decided whether to update them or leave them as history (the game will copy code from `lookdev/`, not its look).
- **Notes:** Listed in [VISUAL_STYLE.md](docs/design/VISUAL_STYLE.md) section 7.
  - 2026-12-14: The designer's six concept images in `docs/art/concept/` are now the target, so the frames are history. `lookdev/` stays as the technical base.
  - 2026-12-14: Closed: the look changed three more times; the v1 to v7 frames, `lookdev/` and `lookdev-bright/` stay as history. The current target is `docs/art/comic-test-4/`.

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
