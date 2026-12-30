import {
  clearCell,
  createEmptyBoard,
  forEachPiece,
  getCell,
  inBounds,
  placePieceOnBoard,
} from "./board.js";
import {
  advanceTwoSquareRun,
  applyMoveOnBoard,
  listAllLegalMoves,
  listLegalMoves,
  playerHasAnyMovablePiece,
  playerHasLegalMoves,
  validateMoveSource,
  violatesTwoSquareRule,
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
import { parseGameState, toSerialized } from "./serialize.js";
import {
  Player,
  type Coord,
  type EngineResult,
  type GameResult,
  type GameState,
  type MoveEvent,
  type Player as PlayerId,
  type Rank,
  type WinReason,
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
    twoSquareRuns: {},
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
  if (!inBounds(coord)) return fail("out_of_bounds", "Square is off the board");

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
  const next: GameState = {
    ...state,
    setupConfirmed,
    phase: bothReady ? "playing" : "setup",
  };
  return ok(bothReady ? checkTurnMobility(next) : next);
}

export function getLegalMoves(state: GameState, from: Coord): LegalMove[] {
  return listLegalMoves(state, from);
}

/** Enumerates moves for `player` (probes off-turn for AI/UI — same as `hasLegalMoves`). */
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
  if (violatesTwoSquareRule(state, source.piece, from, to)) {
    return fail(
      "two_square_rule",
      "A piece may move between the same two squares only three times in a row",
    );
  }

  const applied = applyMoveOnBoard(state.board, from, to, source.piece);
  if ("error" in applied) return { ok: false, error: applied.error };

  const next: GameState = {
    ...state,
    board: applied.board,
    lastMove: applied.event,
    twoSquareRuns: { ...state.twoSquareRuns, [player]: advanceTwoSquareRun(state, applied.event) },
  };

  if (applied.flagCapturedBy) {
    return ok(finish(next, applied.flagCapturedBy, "flag_captured"));
  }

  const opponent = opponentOf(player);
  const immobileLoss = detectNoMovableLoss(next, player, opponent);
  if (immobileLoss) return ok(finish(next, immobileLoss.winner, immobileLoss.reason));

  return ok(checkTurnMobility({ ...next, turn: opponent }));
}

function checkTurnMobility(state: GameState): GameState {
  return playerHasLegalMoves(state, state.turn)
    ? state
    : finish(state, opponentOf(state.turn), "no_legal_moves");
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

function finish(state: GameState, winner: PlayerId, reason: WinReason): GameState {
  return { ...state, phase: "finished", result: { winner, reason } };
}

export function serializeGame(state: GameState): string {
  return JSON.stringify(toSerialized(state));
}

export function deserializeGame(json: string): EngineResult<GameState> {
  try {
    const parsed: unknown = JSON.parse(json);
    const state = parseGameState(parsed);
    if (!state) return fail("invalid_state", "Invalid game state JSON");
    return ok(state);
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

export function autoPlaceClassicArmy(state: GameState, player: PlayerId): EngineResult<GameState> {
  const ranks = classicArmyRanks();
  const coords = allSetupSquares(player).filter((c) => getCell(state.board, c)?.kind === "empty");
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
