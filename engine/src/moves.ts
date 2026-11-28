import {
  BOARD_SIZE,
  clearCell,
  coordsEqual,
  forEachPiece,
  getCell,
  inBounds,
  isLake,
  ORTHOGONAL_DELTAS,
  placePieceOnBoard,
} from "./board.js";
import { resolveCombat } from "./combat.js";
import { canMoveAnyDistance, isImmobile, isMovable, opponentOf } from "./pieces.js";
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
  /** True when the destination holds an enemy piece (attack). */
  readonly isAttack: boolean;
};

function err(code: EngineError["code"], message: string): EngineError {
  return { code, message };
}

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
  if (!cell || cell.kind === "empty" || cell.kind === "lake") {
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
    const cell = getCell(board, { row: r, col: c });
    if (!cell || cell.kind !== "empty") return false;
    r += dRow;
    c += dCol;
  }
  return true;
}

/**
 * Whether a piece at `from` can legally move/attack to `to`.
 * Scouts may travel any clear orthogonal path and may attack at the end.
 * Other movable pieces move exactly one orthogonal step.
 */
export function isLegalDestination(
  board: Board,
  from: Coord,
  to: Coord,
  piece: Piece,
): EngineError | null {
  if (!inBounds(to)) {
    return err("out_of_bounds", "Destination is off the board");
  }
  if (coordsEqual(from, to)) {
    return err("illegal_path", "Must move to a different square");
  }
  if (isLake(to)) {
    return err("lake_square", "Cannot enter a lake");
  }

  const dRow = to.row - from.row;
  const dCol = to.col - from.col;
  const orthogonal = dRow === 0 || dCol === 0;
  if (!orthogonal || (dRow !== 0 && dCol !== 0)) {
    return err("illegal_path", "Moves must be orthogonal");
  }

  const distance = Math.abs(dRow) + Math.abs(dCol);
  const target = getCell(board, to);
  if (!target) {
    return err("out_of_bounds", "Destination is off the board");
  }
  if (target.kind === "lake") {
    return err("lake_square", "Cannot enter a lake");
  }
  if (target.kind === "piece" && target.piece.owner === piece.owner) {
    return err("occupied", "Cannot move onto your own piece");
  }

  if (canMoveAnyDistance(piece.rank)) {
    // Scout: path between must be empty; destination may be empty or enemy.
    if (distance > 1 && !pathClear(board, from, to)) {
      return err("blocked_path", "Scout path is blocked");
    }
    return null;
  }

  // Non-scout: exactly one step
  if (distance !== 1) {
    return err("illegal_path", `${piece.rank} may only move one square`);
  }
  return null;
}

export function listLegalMoves(state: GameState, from: Coord): LegalMove[] {
  const source = validateMoveSource(state, from, state.turn);
  if ("error" in source) return [];

  const { piece } = source;
  const moves: LegalMove[] = [];

  if (canMoveAnyDistance(piece.rank)) {
    for (const delta of ORTHOGONAL_DELTAS) {
      let step = 1;
      while (true) {
        const to = {
          row: from.row + delta.row * step,
          col: from.col + delta.col * step,
        };
        if (!inBounds(to) || isLake(to)) break;
        const cell = getCell(state.board, to);
        if (!cell || cell.kind === "lake") break;
        if (cell.kind === "empty") {
          moves.push({ to, isAttack: false });
          step += 1;
          continue;
        }
        // Occupied
        if (cell.piece.owner !== piece.owner) {
          moves.push({ to, isAttack: true });
        }
        break;
      }
    }
    return moves;
  }

  for (const delta of ORTHOGONAL_DELTAS) {
    const to = { row: from.row + delta.row, col: from.col + delta.col };
    if (isLegalDestination(state.board, from, to, piece) === null) {
      const cell = getCell(state.board, to);
      moves.push({
        to,
        isAttack: cell?.kind === "piece",
      });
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
    if (moves.length > 0) {
      result.push({ from: coord, moves });
    }
  });
  return result;
}

export function playerHasMovablePieceWithMoves(state: GameState, player: Player): boolean {
  // Temporarily consider as if it were player's turn for move listing
  const probe: GameState =
    state.turn === player ? state : { ...state, turn: player, phase: "playing" };
  if (state.phase !== "playing" && state.phase !== "finished") return false;

  let found = false;
  forEachPiece(probe.board, (coord, piece) => {
    if (found) return;
    if (piece.owner !== player || !isMovable(piece.rank)) return;
    const moves = listLegalMoves({ ...probe, turn: player }, coord);
    if (moves.length > 0) found = true;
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
  if (!target) {
    return { error: err("out_of_bounds", "Destination is off the board") };
  }

  let next = clearCell(board, from);
  let combat: CombatOutcome | null = null;
  let flagCapturedBy: Player | null = null;
  let survivingAtTo: Piece | null = piece;

  if (target.kind === "piece") {
    combat = resolveCombat(piece, target.piece);
    switch (combat.kind) {
      case "attacker_wins":
        survivingAtTo = piece;
        break;
      case "defender_wins":
        survivingAtTo = target.piece;
        break;
      case "both_die":
        survivingAtTo = null;
        break;
      case "flag_captured":
        survivingAtTo = piece;
        flagCapturedBy = piece.owner;
        break;
    }
  }

  if (survivingAtTo) {
    next = placePieceOnBoard(next, to, survivingAtTo);
  } else {
    next = clearCell(next, to);
  }

  const event: MoveEvent = { from, to, mover: piece, combat };
  return { board: next, combat, event, flagCapturedBy };
}

/** Debug helper: count empty playable squares (non-lake). */
export function playableSquareCount(): number {
  let n = 0;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!isLake({ row, col })) n += 1;
    }
  }
  return n;
}

export { opponentOf };
