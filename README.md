<p align="center">
  <img src="docs/art/logo-preview.png" alt="Stratego" width="420" />
</p>

<p align="center">
  Classic Stratego in the browser — a fast, fully client-side tabletop duel against a heuristic AI.
</p>

> [!NOTE]
> This project is a demo, not a full or polished reproduction of Stratego. Expect rough edges and missing features.

Inspired by [play.stratego.com](https://play.stratego.com), but rebuilt with a few improvements:

- Instant load times and smooth, responsive interactions
- Fully client-side, with a pure TypeScript rules engine ready for a WASM swap
- Optional recall aids on top of classic fog-of-war rules:
  - **Permanent reveals** keep combat-revealed ranks visible
  - **Movement history** traces where pieces have been and lets you step through moves
  - **Mark moved** leaves footprints on pieces after their first move
  - **Notes** attach private reminders to pieces or the whole game

## Screenshots

| Choose your army | Deploy your formation |
| :---: | :---: |
| ![Side picker with Red and Blue armies](docs/screenshots/picker.webp) | ![Setup screen with formation presets](docs/screenshots/setup.webp) |
| **Command the battlefield** | **Review, track, and annotate** |
| ![Gameplay with a selected scout and highlighted legal moves](docs/screenshots/game.webp) | ![Movement trail, moved marks, and private notes in play](docs/screenshots/recall.webp) |

## Features

- Complete classic rules: setup zone, lakes, two-square rule, combat resolution, and flag capture
- Heuristic AI for both initial army setup and turn-by-turn play
- Three selectable tabletop backgrounds: **Midnight Atlas**, **Living Landscape**, and **Modern War Room**
- Formation editor with **Balanced**, **Aggressive**, and **Defensive** presets, plus save, restore, and auto-place
- Live army roster showing remaining pieces and captured ranks
- Switchable rank labels: `10 = Marshal` or `1 = Marshal`
- On-board combat reveals, last-move ink marks, and optional sound effects
- Responsive layout for desktop and mobile

## Packages

| Path                      | Role                                                   |
| ------------------------- | ------------------------------------------------------ |
| [`engine/`](./engine)     | Classic rules engine + unit tests                      |
| [`ui/`](./ui)             | Board + setup UI, AI, artwork, recall tools, and tests |
| [`docs/art/`](./docs/art) | Art direction, logo assets, and reference studies      |

## Quick start

Requires Node `^22.18 || >=24.11` and pnpm.

```bash
pnpm install
pnpm build:engine
pnpm dev
```

Open http://127.0.0.1:5173

## Checks

```bash
pnpm check          # engine check + build, then UI check
pnpm check:ui       # UI only
```

The UI workspace runs on Vite+ (`vp`), React 19, Tailwind CSS v4, Motion, and Vitest with Testing Library.
