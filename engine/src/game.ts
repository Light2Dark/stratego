import {
  clearCell,
  createEmptyBoard,
  forEachPiece,
  getCell,
  placePieceOnBoard,
} from "./board.js";
import {
  applyMoveOnBoard,
  listAllLegalMoves,
  listLegalMoves,
  playerHasAnyMovablePiece,
  playerHasLegalMoves,
  validateMoveSource,
  type LegalMove,
} from "./moves.js";
import {
  allSetupSquares,
  isSetupComplete,
  validatePlacementTarget,
  validateRankQuota,
} from "./placement.js";
import { classicArmyRanks, createPiece, opponentOf } from "./pieces.js";
import { fail, ok } from "./result.js";
import {
  Player,
  type Coord,
  type EngineResult,
  type GameResult,
  type GameState,
  type MoveEvent,
  type Player as PlayerId,
  type Rank,
} from "./types.js";

export type CreateGameOptions = {
  readonly startingPlayer?: PlayerId;
};

export function createGame(options: CreateGameOptions = {}): GameState {
  return {
    phase: "setup",
    board: createEmptyBoard(),
    turn: options.startingPlayer ?? Player.Red,
    setupConfirmed: { [Player.Red]: false, [Player.Blue]: false },
    result: null,
    lastMove: null,
    nextPieceId: 1,
  };
}

function requireSetupEditable(state: GameState, player: PlayerId): EngineResult<null> {
  if (state.phase !== "setup") return fail("wrong_phase", "Only allowed during setup");
  if (state.setupConfirmed[player]) {
    return fail("setup_already_confirmed", `${player} has already confirmed setup`);
  }
  return ok(null);
}

export function placePiece(
  state: GameState,
  player: PlayerId,
  coord: Coord,
  rank: Rank,
): EngineResult<GameState> {
  const gate = requireSetupEditable(state, player);
  if (!gate.ok) return gate;

  const targetErr = validatePlacementTarget(state.board, player, coord);
  if (targetErr) return { ok: false, error: targetErr };

  const quotaErr = validateRankQuota(state.board, player, rank);
  if (quotaErr) return { ok: false, error: quotaErr };

  const piece = createPiece(`p${state.nextPieceId}`, player, rank);
  return ok({
    ...state,
    board: placePieceOnBoard(state.board, coord, piece),
    nextPieceId: state.nextPieceId + 1,
  });
}

export function clearPlacement(
  state: GameState,
  player: PlayerId,
  coord: Coord,
): EngineResult<GameState> {
  const gate = requireSetupEditable(state, player);
  if (!gate.ok) return gate;

  const cell = getCell(state.board, coord);
  if (!cell || cell.kind !== "piece") return fail("empty_square", "No piece to clear");
  if (cell.piece.owner !== player) return fail("not_your_piece", "Cannot clear an opponent piece");

  return ok({ ...state, board: clearCell(state.board, coord) });
}

export function confirmSetup(state: GameState, player: PlayerId): EngineResult<GameState> {
  if (state.phase !== "setup") return fail("wrong_phase", "Setup already finished");
  if (state.setupConfirmed[player]) {
    return fail("setup_already_confirmed", `${player} has already confirmed setup`);
  }
  if (!isSetupComplete(state.board, player)) {
    return fail("setup_incomplete", `${player} has not placed a full classic army`);
  }

  const setupConfirmed = { ...state.setupConfirmed, [player]: true };
  const bothReady = setupConfirmed[Player.Red] && setupConfirmed[Player.Blue];
  return ok({
    ...state,
    setupConfirmed,
    phase: bothReady ? "playing" : "setup",
  });
}

export function getLegalMoves(state: GameState, from: Coord): LegalMove[] {
  return listLegalMoves(state, from);
}

export function getAllLegalMoves(
  state: GameState,
  player?: PlayerId,
): Array<{ from: Coord; moves: LegalMove[] }> {
  return listAllLegalMoves(state, player ?? state.turn);
}

export function hasLegalMoves(state: GameState, player?: PlayerId): boolean {
  return playerHasLegalMoves(state, player ?? state.turn);
}

export function applyMove(state: GameState, from: Coord, to: Coord): EngineResult<GameState> {
  const player = state.turn;
  const source = validateMoveSource(state, from, player);
  if ("error" in source) return { ok: false, error: source.error };

  const applied = applyMoveOnBoard(state.board, from, to, source.piece);
  if ("error" in applied) return { ok: false, error: applied.error };

  let next: GameState = { ...state, board: applied.board, lastMove: applied.event };

  if (applied.flagCapturedBy) {
    return ok(finish(next, applied.flagCapturedBy, "flag_captured"));
  }

  const opponent = opponentOf(player);
  const loss = detectNoMovableLoss(next, player, opponent);
  if (loss) return ok(finish(next, loss.winner, "no_movable_pieces"));

  next = { ...next, turn: opponent };
  if (!playerHasLegalMoves(next, next.turn)) {
    return ok(finish(next, opponentOf(next.turn), "no_movable_pieces"));
  }
  return ok(next);
}

function detectNoMovableLoss(
  state: GameState,
  mover: PlayerId,
  opponent: PlayerId,
): GameResult | null {
  if (!playerHasAnyMovablePiece(state.board, opponent)) {
    return { winner: mover, reason: "no_movable_pieces" };
  }
  if (!playerHasAnyMovablePiece(state.board, mover)) {
    return { winner: opponent, reason: "no_movable_pieces" };
  }
  return null;
}

function finish(state: GameState, winner: PlayerId, reason: GameResult["reason"]): GameState {
  return { ...state, phase: "finished", result: { winner, reason } };
}

export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

function isGameState(value: unknown): value is GameState {
  if (typeof value !== "object" || value === null) return false;
  const o = value as Record<string, unknown>;
  return Array.isArray(o.board) && typeof o.phase === "string" && typeof o.turn === "string";
}

export function deserializeGame(json: string): EngineResult<GameState> {
  try {
    const parsed: unknown = JSON.parse(json);
    if (!isGameState(parsed)) return fail("invalid_state", "Invalid game state JSON");
    return ok(parsed);
  } catch {
    return fail("invalid_state", "Invalid game state JSON");
  }
}

export function placeArmy(
  state: GameState,
  player: PlayerId,
  placements: ReadonlyArray<{ coord: Coord; rank: Rank }>,
): EngineResult<GameState> {
  let current = state;
  for (const { coord, rank } of placements) {
    const result = placePiece(current, player, coord, rank);
    if (!result.ok) return result;
    current = result.value;
  }
  return ok(current);
}

/** Deterministic full-army setup for tests and AI auto-place. */
export function autoPlaceClassicArmy(
  state: GameState,
  player: PlayerId,
): EngineResult<GameState> {
  const ranks = classicArmyRanks();
  const coords = allSetupSquares(player).filter(
    (c) => getCell(state.board, c)?.kind === "empty",
  );
  if (coords.length < ranks.length) {
    return fail("setup_incomplete", "Not enough empty setup squares");
  }
  const placements: Array<{ coord: Coord; rank: Rank }> = [];
  for (let i = 0; i < ranks.length; i++) {
    const coord = coords[i];
    const rank = ranks[i];
    if (!coord || !rank) return fail("setup_incomplete", "Not enough empty setup squares");
    placements.push({ coord, rank });
  }
  return placeArmy(state, player, placements);
}

export function getPieceAt(state: GameState, coord: Coord) {
  const cell = getCell(state.board, coord);
  return cell?.kind === "piece" ? cell.piece : null;
}

export function listPieces(state: GameState, player?: PlayerId) {
  const out: Array<{ coord: Coord; rank: Rank; owner: PlayerId; id: string }> = [];
  forEachPiece(state.board, (coord, piece) => {
    if (player && piece.owner !== player) return;
    out.push({ coord, rank: piece.rank, owner: piece.owner, id: piece.id });
  });
  return out;
}

export type { LegalMove, MoveEvent };
