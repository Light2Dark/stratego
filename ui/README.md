# `@stratego/ui`

Browser Stratego board + setup UI. Talks to `@stratego/engine` only through its public API.

## Run locally

From the repo root:

```bash
npm install
npm run build -w @stratego/engine
npm run dev -w @stratego/ui
```

Open http://127.0.0.1:5173

## Check

```bash
npm run check -w @stratego/ui
```

## Play flow

1. Pick Red or Blue.
2. Place pieces (tray + tap), or **Auto-place**.
3. **Start game** — AI auto-places the other side and plays random legal moves.
4. Tap your piece, then a highlighted square to move.
