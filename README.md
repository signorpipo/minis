# Minis: A Tetromino Experiment

A fast, endless falling-block game for PC, played in the browser.

In the finished game, landed pieces merge, fill with eggs and hatch into Minis. You pop them at the right moment and build stairs so they can reach the lab's intake and be collected. The full design is in [GAME_DESIGN.md](docs/design/GAME_DESIGN.md).

## Status

Early work in progress. What you can play today is the falling-block core of the first prototype.

- **Works:** start screen, pause, moving and turning pieces, soft and hard drop, line clears, animated landings.
- **Not yet:** landing grace, random piece order, speed levels, game over screen, sound.
- **Later:** merging, eggs and Minis.

The feature-by-feature list is in [PLAN.md](docs/design/PLAN.md).

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer (23 is not supported).

```
npm install
npm run dev
```

Then open http://localhost:5173.

## Controls

| Key | Action |
|---|---|
| ← → | Move |
| ↑ | Turn right |
| Z | Turn left |
| ↓ | Soft drop |
| Space | Hard drop |
| P | Pause |

## Development

Built with TypeScript, [PixiJS](https://pixijs.com) and [Vite](https://vite.dev).

| Command | What it does |
|---|---|
| `npm run check` | Type check, lint and tests |
| `npm run test:browser` | Browser tests (needs Chrome and Edge) |
| `npm run build` | Production build |

| Folder | Content |
|---|---|
| `src/core` | Game rules, independent from rendering |
| `src/render` | Drawing and motion |
| `src/config` | Every tunable value |
| `tests` | Automatic tests |
| `docs` | Design notes and art |

`docs/art/lookdev` and `docs/art/lookdev-bright` are old visual experiments, kept for history.

## License

[ISC](LICENSE.md)
