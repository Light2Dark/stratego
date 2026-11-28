import {
  clearCell,
  coordsEqual,
  forEachPiece,
  getCell,
  inBounds,
  isLake,
  isOrthogonal,
  manhattan,
  ORTHOGONAL_DELTAS,
  placePieceOnBoard,
} from "./board.js";
import { resolveCombat } from "./combat.js";
import { canMoveAnyDistance, isImmobile, isMovable } from "./pieces.js";
import { err } from "./result.js";
import type {
  Board,
  CombatOutcome,
  Coord,
  EngineError,
  GameState,
  MoveEvent,
  Piece,
  Player,
} from "./types.js";

export type LegalMove = {
  readonly to: Coord;
  readonly isAttack: boolean;
};

export function validateMoveSource(
  state: GameState,
  from: Coord,
  player: Player,
): { piece: Piece } | { error: EngineError } {
  if (state.phase === "finished") {
    return { error: err("game_over", "Game is already finished") };
  }
  if (state.phase !== "playing") {
    return { error: err("wrong_phase", "Moves are only allowed during play") };
  }
  if (state.turn !== player) {
    return { error: err("not_your_turn", `It is ${state.turn}'s turn`) };
  }
  if (!inBounds(from)) {
    return { error: err("out_of_bounds", "From square is off the board") };
  }
  const cell = getCell(state.board, from);
  if (!cell || cell.kind !== "piece") {
    return { error: err("empty_square", "No piece on from square") };
  }
  if (cell.piece.owner !== player) {
    return { error: err("not_your_piece", "Cannot move an opponent piece") };
  }
  if (isImmobile(cell.piece.rank)) {
    return { error: err("immobile_piece", `${cell.piece.rank} cannot move`) };
  }
  return { piece: cell.piece };
}

function pathClear(board: Board, from: Coord, to: Coord): boolean {
  const dRow = Math.sign(to.row - from.row);
  const dCol = Math.sign(to.col - from.col);
  let r = from.row + dRow;
  let c = from.col + dCol;
  while (r !== to.row || c !== to.col) {
    if (getCell(board, { row: r, col: c })?.kind !== "empty") return false;
    r += dRow;
    c += dCol;
  }
  return true;
}

export function isLegalDestination(
  board: Board,
  from: Coord,
  to: Coord,
  piece: Piece,
): EngineError | null {
  if (!inBounds(to)) return err("out_of_bounds", "Destination is off the board");
  if (coordsEqual(from, to)) return err("illegal_path", "Must move to a different square");
  if (isLake(to)) return err("lake_square", "Cannot enter a lake");
  if (!isOrthogonal(from, to)) return err("illegal_path", "Moves must be orthogonal");

  const target = getCell(board, to);
  if (!target) return err("out_of_bounds", "Destination is off the board");
  if (target.kind === "piece" && target.piece.owner === piece.owner) {
    return err("occupied", "Cannot move onto your own piece");
  }

  const distance = manhattan(from, to);
  if (canMoveAnyDistance(piece.rank)) {
    if (distance > 1 && !pathClear(board, from, to)) {
      return err("blocked_path", "Scout path is blocked");
    }
    return null;
  }

  if (distance !== 1) {
    return err("illegal_path", `${piece.rank} may only move one square`);
  }
  return null;
}

function scoutMoves(board: Board, from: Coord, piece: Piece): LegalMove[] {
  const moves: LegalMove[] = [];
  for (const delta of ORTHOGONAL_DELTAS) {
    for (let step = 1; ; step++) {
      const to = { row: from.row + delta.row * step, col: from.col + delta.col * step };
      if (!inBounds(to) || isLake(to)) break;
      const cell = getCell(board, to);
      if (!cell || cell.kind === "lake") break;
      if (cell.kind === "empty") {
        moves.push({ to, isAttack: false });
        continue;
      }
      if (cell.piece.owner !== piece.owner) moves.push({ to, isAttack: true });
      break;
    }
  }
  return moves;
}

export function listLegalMoves(state: GameState, from: Coord): LegalMove[] {
  const source = validateMoveSource(state, from, state.turn);
  if ("error" in source) return [];

  const { piece } = source;
  if (canMoveAnyDistance(piece.rank)) {
    return scoutMoves(state.board, from, piece);
  }

  const moves: LegalMove[] = [];
  for (const delta of ORTHOGONAL_DELTAS) {
    const to = { row: from.row + delta.row, col: from.col + delta.col };
    if (isLegalDestination(state.board, from, to, piece) === null) {
      moves.push({ to, isAttack: getCell(state.board, to)?.kind === "piece" });
    }
  }
  return moves;
}

export function listAllLegalMoves(
  state: GameState,
  player: Player,
): Array<{ from: Coord; moves: LegalMove[] }> {
  if (state.phase !== "playing" || state.turn !== player) return [];
  const result: Array<{ from: Coord; moves: LegalMove[] }> = [];
  forEachPiece(state.board, (coord, piece) => {
    if (piece.owner !== player || !isMovable(piece.rank)) return;
    const moves = listLegalMoves(state, coord);
    if (moves.length > 0) result.push({ from: coord, moves });
  });
  return result;
}

/** Whether `player` has at least one legal move (probes turn if needed). */
export function playerHasLegalMoves(state: GameState, player: Player): boolean {
  if (state.phase !== "playing" && state.phase !== "finished") return false;
  const probe: GameState = { ...state, turn: player, phase: "playing" };
  let found = false;
  forEachPiece(probe.board, (coord, piece) => {
    if (found || piece.owner !== player || !isMovable(piece.rank)) return;
    if (listLegalMoves(probe, coord).length > 0) found = true;
  });
  return found;
}

export function playerHasAnyMovablePiece(board: Board, player: Player): boolean {
  let found = false;
  forEachPiece(board, (_c, piece) => {
    if (piece.owner === player && isMovable(piece.rank)) found = true;
  });
  return found;
}

export type ApplyMoveSuccess = {
  readonly board: Board;
  readonly combat: CombatOutcome | null;
  readonly event: MoveEvent;
  readonly flagCapturedBy: Player | null;
};

export function applyMoveOnBoard(
  board: Board,
  from: Coord,
  to: Coord,
  piece: Piece,
): ApplyMoveSuccess | { error: EngineError } {
  const destError = isLegalDestination(board, from, to, piece);
  if (destError) return { error: destError };

  const target = getCell(board, to);
  if (!target) return { error: err("out_of_bounds", "Destination is off the board") };

  let next = clearCell(board, from);
  let combat: CombatOutcome | null = null;
  let flagCapturedBy: Player | null = null;
  let survivor: Piece | null = piece;

  if (target.kind === "piece") {
    combat = resolveCombat(piece, target.piece);
    switch (combat.kind) {
      case "attacker_wins":
      case "flag_captured":
        survivor = piece;
        if (combat.kind === "flag_captured") flagCapturedBy = piece.owner;
        break;
      case "defender_wins":
        survivor = target.piece;
        break;
      case "both_die":
        survivor = null;
        break;
    }
  }

  next = survivor ? placePieceOnBoard(next, to, survivor) : clearCell(next, to);
  return {
    board: next,
    combat,
    event: { from, to, mover: piece, combat },
    flagCapturedBy,
  };
}
