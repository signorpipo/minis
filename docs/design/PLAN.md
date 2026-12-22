# Minis — prototype 1 plan

Saved 2026-12-16, after an independent review. Issue #4. The rules are in [GAME_DESIGN.md](GAME_DESIGN.md), the technical side in [TECH.md](TECH.md).
Animated version, one card per feature: [plan cards](../art/plan-cards/index.html). If the cards and this file disagree, this file wins.

**How we work through it**
- **One feature at a time, only when the designer asks for it.** Then stop for them to try it.
- Before starting a feature, load its design skill (the table in CLAUDE.md, "Skills").
- Each feature comes with its tests, a test page where there is something to watch, and its values in `config`. The panel gets only the controls we need.
- A feature is ticked and merged into `main` only when the designer approves it. Both links work after every merge.
- If a feature turns out too big, split it. 2, 11 and 12 are the big ones.

## Before the list
- [x] The stack and an empty board (merged).
- [x] The board keeps its shadow after a graphics reset (#20) (merged 2026-12-16).
- [x] Cell lines, readouts with fake values and the Debug tab's look, made readable (#19) (merged 2026-12-16).

## Step 1: the core works (plain, nothing animated)

- [x] **1. Seven shapes.** You see all seven pieces standing still, to judge their gaps, corners and the single shade.
  - Checked by: every shape in every rotation.
  - With it: T, J and L appear flat side down. Corners and gaps go into `config`.
  - Built, approved and merged 2026-12-16. The standing shapes were examples, removed with feature 3.
- [x] **2. Debug panel, small for now.** The tab opens a panel with one value that works: the gap between pieces.
  - Checked by: it opens, the slider changes the pieces, it closes.
  - Built, approved and merged 2026-12-16, with the fused next piece and Breakout Orbit's UI motion. It isn't saved: a reload brings the default back.
  - Added later, only when we need it (designer, 2026-12-16: "we can start adding stuff as we go and as we need it"): more values, sections, switches and colours, saving, a rule set per link, Copy changes, reset, fps and draw calls. Don't build these ahead.
  - 2026-12-18: the sliders are now in groups that start closed (Pieces, Next piece, Board), and only a few are kept. Board has Columns (4 to 14) and Rows (3 to 20), asked for by the designer; letting go starts a new game on that size.
  - 2026-12-18, approved by the designer: each group title has an arrow and its sliders sit set in beside a line; the menu stays centred on its tab as groups open; it never shrinks, but slides across with a squish to the tab's other side when it doesn't fit.
- [x] **3. A piece falls.** One T falls by itself, cell by cell, and stops at the floor.
  - Checked by: exact timing, and the cells on screen in Chrome and Edge.
  - Built 2026-12-17 as the smallest version the designer approved, approved the same day ("It does feel right") and merged 2026-12-17. It waits a full 0.8 s before its first step. After a stall it makes up at most 0.25 s, so it never jumps down.
  - With it: the 60-tick loop; `src/app/sample-shapes.ts` deleted.
  - Added later, only when we need it (designer, 2026-12-17): seeds and recorded commands; lint that keeps clock, randomness, browser APIs and other packages out of `core`, plus import limits for `input` and `audio`; pause when the window loses focus; the `/tests` index and its first page; slow motion and step one tick.
  - Settled with features 5 and 6, 2026-12-17: in one tick the piece moves, then turns, then falls.
- [x] **4. Land, stack, restart.** Pieces land and pile up. When it is full, it waits a second and starts again.
  - Checked by: whole runs on every board size and speed: no overlaps, nothing floating, always ends.
  - Built 2026-12-17 as the smallest version the designer approved, and approved the same day ("The rest seems to be okay"), merged 2026-12-17. A piece locks when its next drop fails, the seven shapes take turns, and it starts again by itself (`src/app/start-again.ts`, delete when R restarts).
  - With it: plain locking, the next piece, game over with no room to appear; `test:runs`.
  - Added later, only when we need it (designer, 2026-12-17): a seeded next piece, R to restart; the rules that must always hold, checked every tick; a bot that chooses where to place pieces (`test:bot`).
  - To settle when we reach it: whether a body poking into the hidden rows needs a visible sign.
- [x] **5. Move.** Left and right move the piece. Holding moves once, waits a moment, then repeats.
  - Checked by: walls and pieces block it. Repeat timing is exact.
  - With it: 0.17 s is 10 ticks, 0.05 s is 3.
  - Built 2026-12-17 as approved on the card, and approved the same day ("yes feels right"), merged 2026-12-18. In a tick the move comes first, then the fall. The last arrow pressed wins. Sliding onto ground gives a whole step before the lock, once a row so it can't stall (feature 9 replaces this).
- [x] **6. Turn.** Up and Z turn it. With no room it slides aside, or lifts just enough to turn.
  - Checked by: every turn on floors, walls, stacks and at the top.
  - With it: slide first, then lift; a slide can't jump over a block.
  - Built 2026-12-17 as decided ("build it as we already decided"), approved the same day ("it feels fine now"), merged 2026-12-18; its slower look was approved too ("it does look good now"). In a tick: move, turn, fall. 15 lifts a piece until feature 9. A wall is no block to jump, so the I slides 2 off a wall. A piece may turn into the 2 hidden rows, and locking wholly there is game over.
  - With it, as drawn on the card: a swing (0.09 s on the card, 0.18 s since the designer found it very fast; the rules still turn at once), then one small squash, also after quick turns (`src/render/motion/swing.ts`, a Turn time slider). Near an edge it doesn't pop (designer, 2026-12-17: "squish and do it in a smooth way"): it is pushed off walls and floor and squashes against them (up to 15%), squeezes past pieces (up to 30%), and with no room at all the old outline flows into the new one. A piece that locks mid-turn finishes turning on screen.
- [x] **7. Soft drop.** Holding down makes it 20 times faster, up to 60 rows a second.
  - Checked by: the right speed at every level.
  - Built early, 2026-12-17, at the designer's request ("just quickly implement the down button"), and approved and merged the same day. A press drops a cell at once, down does nothing on the ground, and the piece stays stretched while it rushes.
  - With it: fractions of a row are carried in whole numbers, so every level gets its exact speed; a new press for each piece.
- [x] **8. Hard drop.** Space slams the piece down and locks it at once.
  - Checked by: it always lands in the right cell.
  - With it: a held Space never drops a second piece.
  - Proposed on a card 2026-12-17 and never answered, then set aside for the next-piece preview.
  - Built 2026-12-18 ("go with a hard drop"), and approved the same day ("this feels good"), not merged yet. Space drops and locks in the same tick, also on the ground; holding it drops once. Picture: 70 ms rushing down, a little stretched, then the landing squash and the pile gives (`src/render/motion/slam.ts`, two values in `config`). No streak, shake or sound.
  - Chosen by Claude, not answered by the designer: after a drop there was no warning, so the next piece doesn't fade in from above. It shows as soon as the dropped one is down, with only its bounce.
- [ ] **9. Landing grace.** After touching down you have 0.4 seconds to slide or turn it into place.
  - Checked by: you cannot stall forever.
  - With it: at most 15 restarts of the grace per piece; after that the timer just runs out.
  - To settle when we reach it: whether the count carries on after falling off a ledge (proposal: yes, it is per piece).
- [ ] **10. Piece order.** Random pieces, where a shape that keeps coming back gets less likely. The next one shows on top.
  - Checked by: the odds match our simulation.
  - With it: the fade rounds down; the real next piece replaces the fake one.
  - The real next piece was built early, 2026-12-17, at the designer's request ("I think it will be useful"), and accepted ("it's okay"), merged 2026-12-18 (#27). It shows the order as it is for now, the seven shapes in turn, flat side down, and none when the board is full. It is exactly half the size of a real piece, also in small windows (designer, 2026-12-17).
  - The injection (designer, 2026-12-17), picture only, picked from three tries ("I like it this way"; the other two are deleted): as soon as the landed piece has settled, the next one rises while shrinking (0.7 of a cell), fades out toward a line 1.1 cells above the board and is out of sight 0.15 s. At the lock it fades in from the board's top line, growing, in 0.17 s. If the lock is put off, it winds back. It replaces the fall-in from behind the edge (`src/render/motion/injection.ts`, an Injection time slider). The early start and the top line were accepted the same day ("mostly fine like this, so no need to work much on this for now, maybe later on"), merged 2026-12-18. Known problems: #25, #26.
  - Changed 2026-12-18 at the designer's request: no fade line any more. The next piece rises and shrinks solid, then goes back down while all of it fades, like into a fog. At the lock it fades in as it grows, through a soft top line again (0.195 s, the designer's number). Then, asked the same day: it grows 10% too big and bounces back (an Injection bounce slider). A piece that enters already resting doesn't bounce: it has its landing squash (designer, 2026-12-18). Still sudden to them, so that piece now has no stretch and one soft, longer squash (0.46 s) that sets in before it has fully arrived. Waiting for the designer to try it.
  - Changed 2026-12-21 (designer, after trying the first piece and a hard drop): the first piece of a game, and of each new test setup, plays its whole intro (as long as a normal one, 0.44 s) before the game starts, after a 0.1 s wait (`startWait`); the game waits for it. The first frames after a load count as normal ones, so a slow load can't play the entry at once. After a hard drop or a line the next piece flies out of the top line like after any lock, once the dropped one is down (it used to pop in), and the game keeps running. After a line, it starts to come in as the landed piece starts to inflate (half of the wobble after it lands), not at the lock (designer, 2026-12-21). A piece now enters with only its bottom row on the board and comes in as it falls (rule `spawnAbove`, like the modern games; the board's edge cuts the part above; designer, 2026-12-21, option B). The rule is off by default in `core`, so its older tests still describe pieces that appear in view; the game turns it on. On the dev server, R swaps between the test setups.
- [ ] **11. Lines clear, pieces drop.** A full line goes and whole pieces drop into the holes, which can clear another line.
  - Checked by: whole sequences of play, written as small text boards.
  - With it: clear, split and fall as one feature, so nothing ever hangs in the air; the real line count replaces the fake one.
  - Built 2026-12-18, chosen by the designer on a card with "a quick fall", waiting for them to try it. Full lines clear in the lock's tick, cut bodies split, and bodies fall as solid units until nothing more clears (`src/core/clear.ts`). The line count is real.
  - The designer: "very slow", "like it's loading". The cause was the 0.8 s wait before the lock. A piece that completes a line now locks after 0.15 s (a slider under Pieces).
  - The picture as it is on 2026-12-21, after many tries (`line-clear.ts`, `vanish-view.ts`; the designer has tried it and likes the corners now): the piece comes into its row like any other step (a hard drop rushes down as usual), then **only the piece that landed** wobbles: out, squeezed in, out again, still whole. The others don't move. At 70% of that wobble the squares of the full lines go, **nearest the landed piece first**, each turning its own random way, in place, as a rounded square.
    - **They separate together.** All the squares of one piece let go when its first one starts: each starts as wide as the part of its piece still there and shrinks quickly to its own cell, from its outer end. A whole copy of the piece stays under the cut parts and shrinks toward its middle, so the rounded shape never snaps. The seam lines fade as they let go.
    - **The pieces standing on the line hop** a little out of their squares (stretching up, squashing down; the time of the hop is its own slider) and the pieces stacked on them move with them. Then everything falls, stretching with its speed, and squashes as it lands. The fall waits until every hop is over.
    - Debug: hold Q for slow motion (4x, a slider). The panel is trimmed to the sliders in use. The test boards (`src/app/test-board.ts`, with R for the next one and T to restart it) are on the dev server only when the address has `?test`, for example `http://localhost:5173/?test`. Without it the game is the normal board.
  - Still open: #31 (how the squares vanish, now much reworked) and #33 (attached pieces, reworked) wait for the designer's word. Don't merge: not approved.
- [ ] **12. The picture catches up.** The rules finish instantly and you keep playing while the picture follows. Plain for now, so we test your idea early.
  - Checked by: the picture always ends on the real board, even if you drop fast.
  - With it: plain, with no juice: it exists to test "rules now, picture after" early.
  - To settle when we reach it: a new piece appearing inside a body the picture still shows (proposal: hurry the picture at once).
- [ ] **13. Replays.** You save a run and watch it again exactly, which also lets me reproduce any bug.
  - Checked by: replays end identically. The bot tries slider extremes.
  - With it: seed, rule set and commands in the saved run; seed controls in the panel; the bot also plays at both ends of every rule slider.
- [ ] **14. Speed levels.** It gets faster every 10 lines. The panel can start at any level.
  - Checked by: the right speed at all ten levels.
  - With it: 48, 38, 30, 24, 19, 15, 12, 10, 8 and 6 ticks per row; a start-level slider.
- [ ] **15. Start, pause, game over.** Three simple screens over the board, like your Breakout. It pauses if you leave the window.
  - Built early (designer, 2026-12-22): a **start screen** (title and Play) and **pause with P** (Resume), in Breakout Orbit's menu style (`src/app/screens.ts`, `flow.ts`). The game is frozen until Play. Not built: game over, pause when the window is left.
  - Checked by: whole games from start to restart.
  - With it: the restart guard of 0.6 s.
- [ ] **16. Time and best lines.** The last fake numbers become real, and your record survives a reload.
  - Checked by: saving works, with no fake values left.
  - With it: delete `src/app/sample-readouts.ts`.

**Stop: the designer plays** a complete plain game, tunes it, and tries 10×12, 10×14 and 10×16 (the choice stays provisional until the testers have played).

## Step 2: motion

- [ ] **17. Glide.** Pieces slide between cells instead of jumping. A setting reduces all motion.
  - Checked by: it always ends exactly on its cell.
  - The falling part was built early, 2026-12-17, at the designer's request: 0.1 s a step, at most half a step, none when the system asks for less motion. Sideways glides came with the arrow keys (0.05 s), and the picture is checked every frame so a glide can't overlap an overhang.
  - With it: less motion arrives here, and every later effect obeys it.
- [ ] **18. Stretch and squish.** Pieces stretch as they fall and squish as they land, without covering each other.
  - Checked by: they spring back exactly to their shape.
  - With it: widens only into the gap.
  - Asked for by the designer 2026-12-17 and approved the same day: the squash also sideways (10%, 0.2 s, against the edge it heads for, its own Side squash slider). Revised the same day, because fast moves squished and squashed a lot ("more streamlined, smooth"): on the move there is no squish or stretch, only one squash where it stops or lands, and everything eases (25 ms, a Smoothing slider). Glides no longer end at once: instead the picture is checked every frame and never covers a body (`src/render/motion/piece-motion.ts`).
  - Asked for by the designer 2026-12-17 and approved the same day: while an arrow repeats, the piece stretches out behind itself, growing up to 20% in 0.12 s and a little thinner (not while down is held), only into empty room (`run-stretch.ts`, a Held stretch slider). A tap doesn't stretch.
  - Built early and liked by the designer, 2026-12-17 ("I like the squish"): a squish into each new cell while falling (10%, 0.24 s, 0.28 s when it lands (the designer's number), round, with a tiny bounce back), with a Squish slider in the panel (0 turns it off). S and Z squish no deeper than the gap under their overhang.
  - Built early and kept by the designer, 2026-12-17 ("I really love this"): a spring-like stretch before each drop (12% over 0.2 s, top held, at most half a cell down, only where it can fall). Faster steps stretch less, down to none. A Stretch slider is in the panel. On the move sideways there is no stretch.
  - The step's squish is also the landing squash, with no bigger one on touching down (designer, 2026-12-17).
  - Built then, and "seems to work" for the designer: a new piece fell in from behind the top edge. The injection replaced it the same day (feature 10).
  - Known problem: with fast, mixed keys the piece sometimes pops (#23).
- [ ] **19. Jiggle.** What you hit wobbles, and a neighbor gives way a little to make room for the squish.
  - Checked by: it fades with distance, then stops. Nothing overlaps.
  - Built early and approved by the designer, 2026-12-17: when a piece lands, all the pieces under it squash a little (6%, 70% of that for each piece further down) and what stands on them sinks along, in time with its squish. A Pile squash slider is in the panel. Neighbours at the side don't give way yet. Known problem: while the pile gives, the piece can overlap it (#24).
  - With it: how much the neighbour gives way is a slider that goes down to zero.
- [ ] **20. Line peel.** A cleared line peels away quickly, and faster again in a chain.
  - Checked by: the right length, and it never makes you wait.
  - With it: 12, 7 and 5 ticks to start with.
- [ ] **21. Particles and rings.** A small puff for a landing, more for a line, the most for a chain.
  - Checked by: still 60 frames a second, nothing left behind.
  - With it: no screen shake; no more than 3 flashes a second.

**Stop: the designer plays.** If they approve the look in play, screenshot tests start (`test:look`).

## Step 3: sound

- [ ] **22. Volume and first sound.** A volume slider and mute, like your Breakout, with a landing sound to test them.
  - Checked by: both settings are remembered.
  - With it: sound starts only after a key or click, as browsers require.
- [ ] **23. Piece sounds.** Moving, turning, dropping and landing each get a small generated sound.
  - Checked by: one sound per action, with no pile-ups.
  - With it: all generated in code.
- [ ] **24. Big-moment sounds.** Clears, chains, level ups and game over. The pitch rises through a chain.
  - Checked by: the right sound at the right chain step.
  - With it: all generated in code; no music.

**Stop: the designer plays** the full juicy core.

## Playtest

- [ ] **25. Tester build.** One file you send privately. It opens with a double-click and sends back replays.
  - Checked by: it opens and saves in Chrome and Edge.
  - With it: one HTML file in playtest mode, with the Debug tab (proven 2026-12-16 in Chrome and Edge); replay export.
  - To settle when we reach it: whether testers see a controls hint and the Debug tab.
- [ ] **26. Three testers.** Three people play with no explanation. Then you decide: keep, retune or drop it.
  - Checked by: do they place pieces where they meant to, and replay unasked?
  - With it: 3 people who didn't design it; write the verdict in the brief.
  - To settle when we reach it: how we observe "where they meant to", which replays can't show; the final board size.

## Not in prototype 1
Merging, eggs and popping (#17), Minis and intakes, the sticker look and the key that flips to it, music, touch and gamepad, and anything public (#18).
