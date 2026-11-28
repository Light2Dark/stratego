# Stratego

Browser Stratego (classic rules). Client-side play with a WASM-later-ready rules engine.

## Packages

| Path | Role |
| --- | --- |
| [`engine/`](./engine) | Classic rules engine + unit tests |
| [`ui/`](./ui) | Board + setup UI, polish, heuristic solo AI |

## Quick start

```bash
npm install
npm run build -w @stratego/engine
npm run dev -w @stratego/ui
```

Open http://127.0.0.1:5173

## Checks

```bash
npm run check -w @stratego/engine
npm run check -w @stratego/ui
```
