# `@stratego/engine`

Classic Stratego **rules engine** — pure TypeScript, no UI dependencies.

Designed as a WASM-later-ready API boundary: serializable `GameState`, pure functions, no DOM/browser APIs.

## Features

- 10×10 board with classic lakes
- Engine piece identities (`Rank.Marshal`, `Rank.Spy`, …) independent of display labels
- Setup placement + army quotas
- Turns, legal moves, scout long paths (including attack after slide)
- Combat: Spy↔Marshal, Miner/Bomb, equal ranks, flag capture
- Win: flag captured **or** no movable pieces

## Install / test

From this directory:

```bash
npm install
npm test
npm run build
```

## Public API (sketch)

```ts
import {
  createGame,
  placePiece,
  confirmSetup,
  autoPlaceClassicArmy,
  getLegalMoves,
  applyMove,
  serializeGame,
  Rank,
  Player,
} from "@stratego/engine";
```

See `src/index.ts` for the full export surface.
