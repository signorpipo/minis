# Minis: A Tetromino Experiment — design notes

A fast-paced, stressful, endless falling-block game for PC. Merge to keep your blocks from hatching, pop them at the right moment to release Minis, and build stairs so the Minis can reach an open intake, where the lab collects them as specimens.

## Name
- **Full title:** Minis: A Tetromino Experiment. **Short name and ID:** Minis (`minis` in code and files).
- **Why:** "Minis" is cute and is what the creatures feel like. The subtitle links the game to falling-block puzzles and to the lab.
- **Tetromino** = a shape of four squares joined edge to edge (all seven pieces are tetrominoes). It's a free maths word (tetra = four, plus the "-omino" of domino). "Tetris" and "-tris" names are a trademark: never use them.
- **Checked and dropped:** Petri Panic (a WarioWare microgame), Gloomlings (an egg-hatching creature game), Ecto Minis (a Ghostbusters toy line), Retro Minis (a Hasbro toy line), Minis Escape (too close to the "Mini Escapes" mobile series), Tetro Minis (liked the meaning, but it didn't feel right).
- "Minis" alone is hard to search (M&M's Minis), so the subtitle should always be used where people find the game (store page, title screen).

## Visual direction
The full visual direction, its rules and the evidence behind it are in [VISUAL_STYLE.md](VISUAL_STYLE.md): a glass culture tank in a bright, pastel lab built as a **layered-paper shadow-box**, pieces as **glossy vinyl stickers** with puffy egg stickers, white **paper-sticker Minis**, and an interface built into the lab. Decisions there that touch gameplay:
- **No ghost piece** (no landing preview).
- The **next piece** waits in an injector bulb above the spawn point.
- **Auto-pop warning:** the body trembles and its eggs crack during the last chance (about 1.5 s). No alarm light.
- **Combo** is shown as a draining timer needle with the multiplier.
- **Calm mode** switch: less wobble and camera motion, softer effects.
- **Mini life** is shown by color (white fading to grey), not by bars.
- Line clears **peel off like a sticker strip** (~1 s); chained clears get faster (1 s, 0.6 s, 0.4 s). Inputs still wait until a chain finishes.
- A **merge** shows as a new, bigger sticker slapping down over both bodies; a **pop** tears the body's sticker away and the egg stickers burst into Minis. Both must stay short so play isn't held up.
- The game **speeds up** with a visible "Faster!" sticker, and the **weather** (sun, clouds, rain) follows the speed.

## Controls (PC)
← → move · ↑ rotate · ↓ soft drop · Space hard drop · P pause · mouse click to pop a body
(A touch screen version may suit the click-to-pop even better later.)
- Menus live on a flip panel on the tank's pedestal (menu, play, pause and report sides) and settings are physical switches (see the visual direction); everything must also work with the keyboard (arrows, Enter, Esc).

## Board
- **10 columns × 14 rows** to start (decided 2026-12-14). Not the classic tall, thin 10×20 well: the tank should look like an incubator, close to the concept images.
- At 1080p this gives cells of about 51 px and Minis of about 41 px. The intakes sit at **row 11** (3/4 height).
- Prototype 1 also tries **10×12** (bigger Minis, shorter stairs, tops out faster) and **10×16** (more room, smaller Minis). The playtest decides.

## Pieces
- The normal 7 tetrominoes (4 cells each), one colour per piece type. Colour is only for looks.
- **Piece order: fading chance (decided 2026-12-16).** Random, but seeded and self-correcting: each time a shape is shown its chance drops, and the longer a shape stays away the more likely it gets. Any shape can still come at any time. Each shape has a whole-number weight; showing it cuts the weight, and all the others gain 1.
  - **The fade escalates:** mostly random, but the quicker a shape keeps coming back, the harder it is pushed away. "Soon" means again within the next 3 pieces; a shape that stays away longer starts over.
  - Starting values (to tune): every weight starts at 12. A normal showing keeps 12/16 of the weight, back soon keeps 4/16, back soon again keeps 1/16 (never below 1).
  - Simulated over 3 million pieces, the chance that the next piece is the same goes **13% → 4% → 1%** through those three steps (pure random: 14%). Overall 10.4% repeats, three in a row about 1 in 280 pieces, 99% of waits within 21 pieces.
- **Landing grace (decided 2026-12-16):** a piece that touches down can still slide or turn for about **0.4 s** (to tune), with a limit so it can't stall. A hard drop locks at once.
- Once a piece lands it becomes a **body**. No number is shown: its cells stay visible inside the fused shape, so the player can count them (see VISUAL_STYLE.md).

## Merging
- Two touching bodies with the **same cell count** merge into one body, **whatever their shapes or colors** (a T and an L make an 8). The shape stays exactly as placed.
- Merges chain (4+4=8, then that 8 touching another 8 makes 16).
- A 4 touching only an 8 does nothing, so it's like counting in binary: you need equal partners.
- **A merge keeps the eggs (to test).** The eggs of both bodies add together, but the bigger body has more cells left to fill, so it moves further from auto-popping. Example: a 4 with 3 eggs (75% full) merges with a fresh 4 and becomes an 8 with 3 eggs (37% full).
- After a merge, the kept eggs move to the **top** of the new body (eggs are a number for the whole body, always shown on its top cells). This keeps the "pops can't dig" rule safe.
- So merging does two things: it **buys time** (further from auto-pop) and it can **unlock a pop** (two 4s with 2 eggs each become an 8 with 4 eggs).
- Merges give no points.

## Eggs and popping
- Every body slowly fills with **eggs**, one cell at a time.
- **Fixed rate:** every egg takes the same time to form, in every body (starting value: about 1.5 s, to tune). So a 4 fills in about 6 s, an 8 in 12 s, a 16 in 24 s.
- **Order (to test):** the top row fills first, then the next row down. Within a row, eggs start on the side **closest to the center of the screen** and move toward the wall:
  - Body on the left half: each row fills from its right end toward the left wall.
  - Body on the right half: each row fills from its left end toward the right wall.
  - Body across the center: each row fills from its middle outward.
- Why: an early pop then leaves the leftover cells against the wall, where the intakes are, so they make a natural first step for a stair.
- The effect only shows in the last, partly filled row (full rows hatch completely), and it does nothing for 1-cell-wide shapes like a vertical I.
- Only **fully formed** eggs hatch. Every cell without a finished egg stays behind as a block.
- **Manual pop (to test):** a body can be popped when it has **at least 4 finished eggs AND at least half of its cells are eggs**. A poppable body shows a clear sign (sparkles around it; see VISUAL_STYLE.md). A 4 with 2 eggs can't pop (not 4 eggs yet), and a 16 with 4 eggs can't pop either (it needs 8). This stops big bodies from being popped cheaply.
- Clicking hatches only the egg cells, and the rest stays behind as a smaller body with no eggs. These Minis are **calm** (normal life timer).
- **Last chance (decided 2026-12-16, to test):** when a body is all eggs it trembles for about **1.5 s** (to tune) before it hatches on its own. A click during that time is a manual pop: the whole body goes, with nothing left behind, and the Minis are **calm**. This is the only way to pop a single 4-cell piece by hand.
- **Auto-pop:** when the last chance runs out, the body hatches on its own. These Minis are **panicked** (a "hurry up" state, like the late-game rush in classic arcade games): they have **half the life timer** and **move faster**. If a path is ready, the speed gets them collected sooner. If not, many will turn to stone.
- Because eggs form from the top, popping early removes the top of a body and leaves its base, so you can't dig down by popping.
- Emergent skill: wait for the last chance to pop a body clean, at the risk of missing it and getting panicked Minis. Popping earlier is safer but leaves a leftover, and under 4 cells that is debris.
- Since eggs always sit on the top cells, an auto-pop (all eggs) always takes the whole body. It **leaves nothing** behind, also in prototypes without Minis: no stand-in stone (decided 2026-12-16).

## Debris (bodies smaller than 4) — to test
- A body with fewer than 4 cells is **debris**: it grows no eggs and never auto-pops.
- Debris comes from line clears that cut a body (any eggs it had are lost) and from pop leftovers (like the 1 cell left by popping an 8 at 7 eggs).
- Debris can still merge (1+1=2, 2+2=4, 3+3=6). Once a body reaches 4 or more cells, it starts growing eggs again.
- Otherwise only a line clear removes it.
- Ladder of "badness": normal blocks hatch on their own, debris needs a merge or a line, stone needs a line.
- Fallback if it's too punishing: let small pieces grow eggs too.

## Resolving a placement
- After a piece locks, the board resolves in **one fixed order**, repeated until nothing changes:
  1. Clear full lines.
  2. Split cut bodies; parts under 4 cells become debris (their eggs die).
  3. Bodies fall.
  4. Merges.
  5. Back to 1 while anything changed.
- Only then do Minis react (lifted, knocked) and the next piece appears.
- **Bodies fall as solid units:** after a clear or a pop, each body drops as one piece until it lands (not classic Tetris row-shifting). This allows chain reactions, like a fall that completes another line.
- Keys and clicks pressed during a chain reaction wait until it finishes; they never apply halfway through.

## Line clears
- A full row clears like in normal Tetris. It **releases no Minis**: it's just a clear.
- Bodies that lose cells shrink (and can split), so their count changes.
- If a cut leaves a part with fewer than 4 cells, that part becomes debris and **its eggs die** (they're lost).
- Line clears are the **only** way to remove stone.

## Minis
- Minis walk on your blocks and turn around at walls.
- **Climbing:** Minis can only hop up a **1-cell step**. They can never climb 2 cells on their own; anything taller than 1 cell blocks them unless other Minis form a step.
- Each Mini **picks a target intake once** (when it hatches, or when its intake closes) and sticks to it. This avoids pacing back and forth in the middle of the board.
- When an intake closes, Minis wait a short moment (about 0.3 s) before turning around, so it looks natural.
- **Stuck Minis become platforms:** if a Mini makes no progress for about 2 s (it cannot go any higher), it **stops** in a clear brace pose and becomes a **step** for other Minis. If it stays stuck a long time it dozes off (still a step). It moves again as soon as a path opens.
- **Mini stairs:** Minis can climb on top of stopped Minis (a stopped Mini counts as a 1-cell step). A crowd of stuck Minis slowly builds its own living stair. **Every move is still one step up:** stopped Minis form a staircase, and a Mini can never jump onto a tower taller than one step. If a stopped Mini finds a way again, it moves on (anyone on top falls off).
- When a stopped Mini's life runs out it turns to **stone in place** (no rolling), so the living stair becomes a real stone step that helps the others. Free-walking Minis still roll downhill as a ball when they die.
- Minis are a small set of states: walk (waddle), hop (1 cell), fall, lifted, knocked, platform (brace, then dozing), being collected, dying. Their look and animation for each state are in [VISUAL_STYLE.md](VISUAL_STYLE.md).
- Minis **can't be killed** by pieces. If a piece or falling body hits one, it gets lifted on top of it. You can use this as an elevator, but it costs space and the extra blocks don't get time to hatch.
- **Exception:** if a Mini is lifted but there's no room above it (it's already on the top row), it dies: it curls into a ball and rolls down like any dying Mini.
- Each Mini has a life timer (half as long if it was panicked). When it runs out, the Mini curls into a ball, **rolls downhill** (falls if the cell below is empty, otherwise rolls toward the lower side), and becomes a **stone block** where it stops. Stones often fill holes, which can help finish lines, but they can also block a stair.
- **The ball knocks other Minis:** any Mini in its path is bumped and falls down to the cell below (it isn't hurt). This can knock Minis off your stairs, so crowds and dying Minis make each other unpredictable.
- Stone falls like normal Tetris blocks, never merges, never hatches, and is removed only by a line clear.

## Intakes (collecting the Minis)
- The Minis are not escaping: they are **specimens**, and the lab **collects** them for analysis. Round **intakes** in the tank walls suck them into tubes that end in the specimen jars.
- Minis are **drawn to open intakes** (the airflow and the cyan light pull them, like moths to a lamp).
- Two intakes, one on the **left** wall and one on the **right**, at about **3/4 of the board height** (a few rows below the top). Close enough to the top that building up to them is a risk.
- Intakes **open and close** on timers: sometimes both are open, sometimes only one.
- Fairness rules: a closing intake always shows a countdown, and both intakes are never closed at the same time.
- Moving intakes mean you keep rebuilding your stairs in a new direction.

## Feedback strength (game feel)
- Match feedback to importance: **small** for a merge, **medium** for a manual pop or a line clear, **large** for an auto-pop. The auto-pop is announced by the body itself (trembling, cracking eggs) and by panicked Minis, not by an alarm light (see the visual direction).
- Freeze frames stay under 0.15 s and never happen during a hard drop. No more than 3 flashes per second (a panicked swarm could flash a lot).

## Teaching the systems
- An endless run unlocks systems over the first minutes instead of showing everything at once. Starting idea: 0-1 min merges and eggs; 1-2 min Minis with one intake; 2-4 min intakes open and close; 4+ min panic and rolling stone.

## Score and game over
- Endless, no win. Points come **only** from Minis that are collected. Every Mini scores the same, wherever it came from (manual pop or auto-pop), times the combo.
- Combo: collections less than 2.5 s apart raise the multiplier.
- Fall speed increases the longer you survive.
- Game over when the stack reaches the top (a new piece can't spawn). The best score is saved.
- There are a lot of timers (eggs, Mini life, intakes, combo, fall speed). That fits a stressful game, but each timer must be easy to read. To be checked in play.

## Open questions
- **Can Minis still reach the intakes?** Intakes sit at 3/4 height and Minis now only hop 1 cell, so every collection needs a built stair or a living staircase. Watch in the first Mini prototype whether collections are too rare (fallbacks: lower intakes early in a run, or let the teaching phase start with a low intake).
- **Do walking Minis block each other?** Minis are about 0.8 of a cell wide. Proposal: walking Minis can pass through each other; only stopped Minis (platforms) are solid. To confirm.
- **Line-clear timing:** the ~1 s peel pauses play (inputs wait for the chain). It may feel slow at high fall speed; consider shortening it as speed rises.
- **Board size:** 10×14 to start; confirm against 10×12 and 10×16 in prototype 1 (see Board).
- **Soft pieces and no ghost piece:** do stretching, wobbly pieces make players misjudge drops at speed? Check while playing.
- Readability: mostly answered in [VISUAL_STYLE.md](VISUAL_STYLE.md) (debris, stone, poppable, panicked Minis, intake countdowns, Mini life by color). Still to check in play: minimum sizes and how readable it all is at speed.
- Pop rule (4 eggs and half full): fair, or too punishing? To test.
- Keeping eggs on merge: does it make popping too easy? To test.
- How long the intake timers are, and how often both are open.

### Prototype 1 brief (starting defaults; the designer hasn't given the go yet)
- **Question:** does the falling-block core feel good?
- **Steps:** the core working, then motion and squish, then sounds. Playable after each, at both links.
- **Rotation:** a piece that turns against a wall nudges one cell aside.
- **Holding left or right:** moves once, pauses briefly, then repeats.
- **Speed:** starts at about 0.8 s per row and slowly gets faster.
- **Readouts:** lines, next piece, time. No score (points only come from Minis).
- **Keep if:** a new player puts pieces where they meant to and replays unprompted.
- **Kill or retune if:** moves and drops still feel wrong after tuning.
- **Timebox:** the three steps, with a stop after each for the designer to play (decided 2026-12-16).

### To settle before prototype 2, merge, eggs and popping (proposals, not decisions)
- **No pressure without Minis (known risk).** An auto-pop leaves nothing, so an unmerged piece clears itself about 7.5 s after landing and the board tends to empty. Proposal: judge only the feel of merging and popping there, and judge difficulty once Minis and stone are in.
- **Fall speed against egg time.** A lone 4 is gone about 7.5 s after landing. If the next piece falls slower than about 0.55 s per row, its merge partner can't arrive in time without a drop. Proposal: both on sliders.
- **Which partner merges** when a body touches several equal ones? Proposal: one only; the body below first, then the longest shared edge.
- **What a manual pop gives** with no Minis. Proposal: a "popped" counter, for the playtest only.
- **Do eggs and the last chance pause during a line peel,** while input waits? Proposal: yes, they freeze.
- **Debris** is listed with the intakes, but pops and line clears already create it here. Proposal: include it, with the fallback as a switch.
- **Bodies falling onto the active piece** after a pop. Proposal: they rest on it until it moves or lands.
- **A merged body's colour.** Proposal: that of the body that was already there (moot in the prototype, which uses one shade for all; revisit whether shade should show cell count once bodies merge).
- **Keep and kill signals.** Proposal: keep if a new player pops on purpose and replays unprompted; kill if it is only fun after explanation.

## Ideas parked for later
- Line clears releasing a Mini (removed for now: a line is just a clear).
- Touch screen version.
- A pop could break nearby stone (rejected for now: only lines remove stone).
- Minis collect items before being collected.
- Handmade levels with goals.

## Build plan (when we prototype again)
The prototype stays playable next to the real game (TECH.md, "Two games, always playable"). New rules are **trial rules** there until they prove fun; then they are **approved** and reach the real game. Players only ever get approved rules, in both looks.

One question per prototype, each with a short brief (question, keep-if, kill-if, timebox), played by someone who didn't design it:
1. "Does the falling-block core feel good?" Pieces, controls, line clears and juice: **motion and squish first, then sounds, both in this phase**. **No merging, no eggs and no Minis** (decided 2026-12-16). The next mechanics start only once this works and feels juicy.
2. "Is merge + eggs + popping fun on its own?"
3. "Do the Minis read clearly and feel fair?" (one intake)
4. "What intake rhythm feels good?" (two intakes, debris, rolling stone, ball knock)

## Note
The old `index.html` prototype (old scoring, one exit, no living staircase, old "Peeps" name) was deleted; it is still in the first git commit if ever needed.
The `lookdev/` and `lookdev-bright/` folders are old 3D visual tests (three.js), not gameplay. The game is 2D with PixiJS now (TECH.md); they are kept as history.
