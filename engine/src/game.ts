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
  playerHasMovablePieceWithMoves,
  validateMoveSource,
  type LegalMove,
} from "./moves.js";
import {
  isSetupComplete,
  validatePlacementTarget,
  validateRankQuota,
} from "./placement.js";
import { createPiece, opponentOf } from "./pieces.js";
import {
  Player,
  Rank,
  type Coord,
  type EngineResult,
  type GameResult,
  type GameState,
  type MoveEvent,
  type Player as PlayerType,
  type Rank as RankType,
} from "./types.js";

function ok<T>(value: T): EngineResult<T> {
  return { ok: true, value };
}

function fail<T = never>(code: Parameters<typeof errorOf>[0], message: string): EngineResult<T> {
  return { ok: false, error: errorOf(code, message) };
}

function errorOf(
  code:
    | "out_of_bounds"
    | "lake_square"
    | "occupied"
    | "empty_square"
    | "not_your_piece"
    | "immobile_piece"
    | "illegal_path"
    | "blocked_path"
    | "wrong_phase"
    | "setup_incomplete"
    | "setup_already_confirmed"
    | "invalid_placement_zone"
    | "rank_quota_exceeded"
    | "not_your_turn"
    | "game_over",
  message: string,
) {
  return { code, message };
}

export type CreateGameOptions = {
  /** Whose turn starts once both setups are confirmed. Default: Red. */
  readonly startingPlayer?: PlayerType;
};

/**
 * Create a fresh classic game in setup phase with an empty board (lakes placed).
 */
export function createGame(options: CreateGameOptions = {}): GameState {
  const startingPlayer = options.startingPlayer ?? Player.Red;
  return {
    phase: "setup",
    board: createEmptyBoard(),
    turn: startingPlayer,
    setupConfirmed: { [Player.Red]: false, [Player.Blue]: false },
    result: null,
    lastMove: null,
    nextPieceId: 1,
  };
}

/**
 * Place a piece during setup. Replacing is not allowed — clear first.
 * Enforces setup zone and classic army quotas.
 */
export function placePiece(
  state: GameState,
  player: PlayerType,
  coord: Coord,
  rank: RankType,
): EngineResult<GameState> {
  if (state.phase !== "setup") {
    return fail("wrong_phase", "Placement only allowed during setup");
  }
  if (state.setupConfirmed[player]) {
    return fail("setup_already_confirmed", `${player} has already confirmed setup`);
  }

  const targetErr = validatePlacementTarget(state.board, player, coord);
  if (targetErr) return { ok: false, error: targetErr };

  const quotaErr = validateRankQuota(state.board, player, rank);
  if (quotaErr) return { ok: false, error: quotaErr };

  const piece = createPiece(`p${state.nextPieceId}`, player, rank);
  const board = placePieceOnBoard(state.board, coord, piece);
  return ok({
    ...state,
    board,
    nextPieceId: state.nextPieceId + 1,
  });
}

/**
 * Remove own piece from a setup square (before confirm).
 */
export function clearPlacement(
  state: GameState,
  player: PlayerType,
  coord: Coord,
): EngineResult<GameState> {
  if (state.phase !== "setup") {
    return fail("wrong_phase", "Clearing placements only allowed during setup");
  }
  if (state.setupConfirmed[player]) {
    return fail("setup_already_confirmed", `${player} has already confirmed setup`);
  }
  const cell = getCell(state.board, coord);
  if (!cell || cell.kind !== "piece") {
    return fail("empty_square", "No piece to clear");
  }
  if (cell.piece.owner !== player) {
    return fail("not_your_piece", "Cannot clear an opponent piece");
  }
  return ok({
    ...state,
    board: clearCell(state.board, coord),
  });
}

/**
 * Confirm a player's full classic army setup. When both players confirm,
 * the game enters the playing phase.
 */
export function confirmSetup(state: GameState, player: PlayerType): EngineResult<GameState> {
  if (state.phase !== "setup") {
    return fail("wrong_phase", "Setup already finished");
  }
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
  player?: PlayerType,
): Array<{ from: Coord; moves: LegalMove[] }> {
  const p = player ?? state.turn;
  return listAllLegalMoves(state, p);
}

/**
 * Apply a move for the player whose turn it is.
 * Handles combat, turn swap, and win detection (flag / no movable pieces).
 */
export function applyMove(state: GameState, from: Coord, to: Coord): EngineResult<GameState> {
  const player = state.turn;
  const source = validateMoveSource(state, from, player);
  if ("error" in source) {
    return { ok: false, error: source.error };
  }

  const applied = applyMoveOnBoard(state.board, from, to, source.piece);
  if ("error" in applied) {
    return { ok: false, error: applied.error };
  }

  let next: GameState = {
    ...state,
    board: applied.board,
    lastMove: applied.event,
  };

  if (applied.flagCapturedBy) {
    return ok(finish(next, applied.flagCapturedBy, "flag_captured"));
  }

  // After a move, check whether the opponent (or current player after losses)
  // has been left with no movable pieces.
  const opponent = opponentOf(player);
  const loss = detectNoMovableLoss(next, player, opponent);
  if (loss) {
    return ok(finish(next, loss.winner, "no_movable_pieces"));
  }

  next = { ...next, turn: opponent };

  // Also: if the player to move now has no legal moves, they lose.
  if (!playerHasMovablePieceWithMoves(next, next.turn)) {
    return ok(finish(next, opponentOf(next.turn), "no_movable_pieces"));
  }

  return ok(next);
}

function detectNoMovableLoss(
  state: GameState,
  mover: PlayerType,
  opponent: PlayerType,
): GameResult | null {
  // If opponent has no movable pieces left at all, mover wins.
  if (!playerHasAnyMovablePiece(state.board, opponent)) {
    return { winner: mover, reason: "no_movable_pieces" };
  }
  // If mover somehow has none left (shouldn't happen via own move unless both_die
  // wiped their last movable — still check).
  if (!playerHasAnyMovablePiece(state.board, mover)) {
    return { winner: opponent, reason: "no_movable_pieces" };
  }
  return null;
}

function finish(
  state: GameState,
  winner: PlayerType,
  reason: GameResult["reason"],
): GameState {
  return {
    ...state,
    phase: "finished",
    result: { winner, reason },
  };
}

/**
 * Serialize game state to a JSON-friendly plain object (WASM / persistence boundary).
 */
export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

/**
 * Deserialize a previously serialized game. Performs a shallow structural check.
 */
export function deserializeGame(json: string): EngineResult<GameState> {
  try {
    const parsed = JSON.parse(json) as GameState;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.board ||
      !parsed.phase ||
      !parsed.turn
    ) {
      return fail("wrong_phase", "Invalid game state JSON");
    }
    return ok(parsed);
  } catch {
    return fail("wrong_phase", "Invalid game state JSON");
  }
}

/**
 * Test / AI helper: place an entire army from a list of {coord, rank}.
 * Does not confirm setup.
 */
export function placeArmy(
  state: GameState,
  player: PlayerType,
  placements: ReadonlyArray<{ coord: Coord; rank: RankType }>,
): EngineResult<GameState> {
  let current = state;
  for (const { coord, rank } of placements) {
    const result = placePiece(current, player, coord, rank);
    if (!result.ok) return result;
    current = result.value;
  }
  return ok(current);
}

/**
 * Build a canonical full classic army placement in row-major order within the
 * player's setup zone. Useful for tests and AI auto-setup.
 */
export function autoPlaceClassicArmy(state: GameState, player: PlayerType): EngineResult<GameState> {
  const ranks: RankType[] = [];
  const quotas: Array<[RankType, number]> = [
    [Rank.Flag, 1],
    [Rank.Spy, 1],
    [Rank.Scout, 8],
    [Rank.Miner, 5],
    [Rank.Sergeant, 4],
    [Rank.Lieutenant, 4],
    [Rank.Captain, 4],
    [Rank.Major, 3],
    [Rank.Colonel, 2],
    [Rank.General, 1],
    [Rank.Marshal, 1],
    [Rank.Bomb, 6],
  ];
  for (const [rank, count] of quotas) {
    for (let i = 0; i < count; i++) ranks.push(rank);
  }

  const rows = player === Player.Blue ? [0, 1, 2, 3] : [6, 7, 8, 9];
  const coords: Coord[] = [];
  for (const row of rows) {
    for (let col = 0; col < 10; col++) {
      const cell = getCell(state.board, { row, col });
      if (cell?.kind === "empty") coords.push({ row, col });
    }
  }

  if (coords.length < ranks.length) {
    return fail("setup_incomplete", "Not enough empty setup squares");
  }

  const placements = ranks.map((rank, i) => ({
    coord: coords[i]!,
    rank,
  }));
  return placeArmy(state, player, placements);
}

/** Quick accessors re-exported for API consumers. */
export function getPieceAt(state: GameState, coord: Coord) {
  const cell = getCell(state.board, coord);
  return cell?.kind === "piece" ? cell.piece : null;
}

export function listPieces(state: GameState, player?: PlayerType) {
  const out: Array<{ coord: Coord; rank: RankType; owner: PlayerType; id: string }> = [];
  forEachPiece(state.board, (coord, piece) => {
    if (player && piece.owner !== player) return;
    out.push({ coord, rank: piece.rank, owner: piece.owner, id: piece.id });
  });
  return out;
}

export type { LegalMove, MoveEvent };
