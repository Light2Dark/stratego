# Stratego

Browser Stratego (classic rules). Client-side play with a WASM-later-ready rules engine.

## Packages

| Path                  | Role                                        |
| --------------------- | ------------------------------------------- |
| [`engine/`](./engine) | Classic rules engine + unit tests           |
| [`ui/`](./ui)         | Board + setup UI, polish, heuristic solo AI |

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
