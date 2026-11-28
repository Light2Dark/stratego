# `@stratego/engine`

Classic Stratego rules engine — pure TypeScript, no UI dependencies.

Designed as a swappable module: UI, AI, and storage talk to this API; a WASM build can replace the implementation later without changing callers.

## Module map

| File | Responsibility |
| --- | --- |
| `types.ts` | Shared types + `Rank` / `Player` identities |
| `board.ts` | 10×10 grid, lakes, cell helpers |
| `pieces.ts` | Army composition, mobility (combat strength private) |
| `combat.ts` | Attack resolution (locked classic rules) |
| `placement.ts` | Setup zones + quotas |
| `moves.ts` | Legal moves + board mutation |
| `game.ts` | Game lifecycle API |
| `serialize.ts` | Persistence / WASM state validation |
| `result.ts` | `ok` / `fail` helpers |

## Scripts

```bash
npm install
npm run check   # typecheck + lint + tests
npm test
npm run build
```

## Public API (UI / AI oriented)

```ts
import {
  createGame,
  placePiece,
  confirmSetup,
  autoPlaceClassicArmy,
  getLegalMoves,
  getAllLegalMoves,
  hasLegalMoves,
  applyMove,
  serializeGame,
  deserializeGame,
  Rank,
  Player,
} from "@stratego/engine";
```

Engine ranks are semantic (`Rank.Marshal`, `Rank.Spy`). Map to display numbers (10 / 1 / …) only in the UI layer.
