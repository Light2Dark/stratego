# `@stratego/ui`

Browser Stratego board + setup UI. Talks to `@stratego/engine` only through its public API.

## Run locally

From the repo root:

```bash
pnpm install
pnpm build:engine
pnpm dev
```

Open http://127.0.0.1:5173

## Check

```bash
pnpm --filter @stratego/ui check
```

Runs `vp check` (Oxfmt, Oxlint, typecheck), `vp test` (Vitest + Testing Library), and `vp build`.

## Stack

- Vite+ (`vp`) with React 19 and TypeScript
- Tailwind CSS v4 (theme tokens + utilities) with custom surface classes for the tabletop chrome
- CSS for on-board combat and ink marks, Motion (`motion/react`) for results. Both honor reduced motion.
- Vitest + Testing Library for component tests

## AI module (`src/ai/`)

Swappable opponents behind `MoveAi` / `SetupAi`:

| Export                                | Role                                                                             |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `heuristicMoveAi` / `defaultMoveAi`   | Prefer flag takes, winning high-value captures, miner↔bomb; avoid known suicides |
| `randomMoveAi`                        | Uniform random legal move (baseline / fallback)                                  |
| `heuristicSetupAi` / `defaultSetupAi` | Flag on back row, bombs nearby, officers forward                                 |
| `shuffledSetupAi`                     | Fully shuffled legal army                                                        |

## Recall module (`src/recall/`)

Perfect-recall presentation helpers (off by default; classic fog unchanged):

| Toggle            | Behaviour                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Movement history  | Hold Shift to preview either army. Right-click or long-press to pin, then step through moves. Escape dismisses.                                    |
| Mark moved        | Show footprints after a piece’s first move. Turning this off hides the prints and preserves movement records.                                      |
| Permanent reveals | After combat, keep known ranks visible; toggle hides labels without clearing `revealedRanks`                                                       |
| Notes             | Private game note + per-piece notes (select / focus / long-press to target a piece); toggle hides the panel and marks without clearing stored text |

## Play flow

1. Pick Red or Blue.
2. Place pieces (tray + tap), or **Auto-place**.
3. **Start game** — AI auto-places the other side (heuristic setup) and plays heuristic legal moves (prefer advantageous captures; random AI kept as a swappable fallback).
4. Tap your piece, then a highlighted square to move.
