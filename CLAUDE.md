# Minis (merge-block falling-block game)

Read these before working on the game:
- [GAME_DESIGN.md](GAME_DESIGN.md): the gameplay rules (merging, eggs, popping, Minis, exits, score), open questions and the build plan.
- [docs/VISUAL_STYLE.md](docs/VISUAL_STYLE.md): the agreed visual direction, the rules every screen must follow, the Mini design, and the evidence (concept frames, 3D tests, reference games) with links to every file.

Project layout:
- `index.html`: an old gameplay prototype, out of date (kept only as reference).
- `lookdev/`: 3D look test in TypeScript + Vite + three.js; the technical base for the real game's rendering. Run with `npm --prefix lookdev run dev`.
- `docs/concept/`: flat concept frames v1 to v7 (`review.html` shows them all; `gen7.py` is current).
- `docs/visual-inspiration/`: reference game pickers with screenshots.
- `docs/mood-test/`: the first, rougher 3D test.

Target: TypeScript for the web, three.js, PC first.
