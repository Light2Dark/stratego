/**
 * Classic Stratego rules engine — pure logic, no UI deps.
 * Swappable boundary for UI / AI / storage / future WASM.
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
  isOrthogonal,
  manhattan,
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
  hasLegalMoves,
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
  armyQuota,
  canMoveAnyDistance,
  classicArmyRanks,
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

export { STATE_VERSION } from "./serialize.js";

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
