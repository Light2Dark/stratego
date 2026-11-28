/**
 * @stratego/engine — classic Stratego rules engine.
 *
 * Pure logic, no UI dependencies. Designed so the same API can later be
 * compiled/bound to WASM while the web UI talks to this boundary.
 */

export {
  BOARD_SIZE,
  LAKE_COORDS,
  coordKey,
  coordsEqual,
  createEmptyBoard,
  forEachPiece,
  getCell,
  inBounds,
  isLake,
} from "./board.js";

export { resolveCombat } from "./combat.js";

export {
  applyMove,
  autoPlaceClassicArmy,
  clearPlacement,
  confirmSetup,
  createGame,
  deserializeGame,
  getAllLegalMoves,
  getLegalMoves,
  getPieceAt,
  listPieces,
  placeArmy,
  placePiece,
  serializeGame,
  type CreateGameOptions,
  type LegalMove,
} from "./game.js";

export {
  ALL_RANKS,
  CLASSIC_ARMY,
  COMBAT_STRENGTH,
  armyQuota,
  canMoveAnyDistance,
  createPiece,
  isImmobile,
  isMovable,
  opponentOf,
} from "./pieces.js";

export {
  allSetupSquares,
  countRanksOnBoard,
  expectedArmySize,
  isInSetupZone,
  isSetupComplete,
  setupRows,
} from "./placement.js";

export {
  Player,
  Rank,
  type Board,
  type Cell,
  type CombatOutcome,
  type Coord,
  type EngineError,
  type EngineErrorCode,
  type EngineResult,
  type GamePhase,
  type GameResult,
  type GameState,
  type MoveEvent,
  type Piece,
  type WinReason,
} from "./types.js";
