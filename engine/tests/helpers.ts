import {
  Player,
  Rank,
  applyMove,
  autoPlaceClassicArmy,
  confirmSetup,
  createEmptyBoard,
  createGame,
  createPiece,
  type Coord,
  type GameState,
  type Piece,
  type Player as PlayerType,
  type Rank as RankType,
} from "../src/index.js";
import { placePieceOnBoard } from "../src/board.js";

export function must<T>(result: { ok: true; value: T } | { ok: false; error: unknown }): T {
  if (!result.ok) {
    throw new Error(`Expected ok, got error: ${JSON.stringify(result.error)}`);
  }
  return result.value;
}

/** Both sides auto-place classic armies and confirm → playing. */
export function startClassicGame(startingPlayer: PlayerType = Player.Red): GameState {
  let state = createGame({ startingPlayer });
  state = must(autoPlaceClassicArmy(state, Player.Red));
  state = must(autoPlaceClassicArmy(state, Player.Blue));
  state = must(confirmSetup(state, Player.Red));
  state = must(confirmSetup(state, Player.Blue));
  if (state.phase !== "playing") {
    throw new Error(`Expected playing, got ${state.phase}`);
  }
  return state;
}

/**
 * Build a custom mid-game board for combat/movement tests.
 * Clears setup constraints — directly constructs a playing state.
 */
export function playingBoard(
  pieces: ReadonlyArray<{ coord: Coord; owner: PlayerType; rank: RankType; id?: string }>,
  turn: PlayerType = Player.Red,
): GameState {
  let board = createEmptyBoard();
  let nextId = 1;
  for (const p of pieces) {
    const id = p.id ?? `t${nextId++}`;
    const piece = createPiece(id, p.owner, p.rank);
    board = placePieceOnBoard(board, p.coord, piece);
  }
  return {
    phase: "playing",
    board,
    turn,
    setupConfirmed: { [Player.Red]: true, [Player.Blue]: true },
    result: null,
    lastMove: null,
    nextPieceId: nextId,
  };
}

export function pieceAt(state: GameState, coord: Coord): Piece | null {
  const row = state.board[coord.row];
  const cell = row?.[coord.col];
  return cell?.kind === "piece" ? cell.piece : null;
}

export function move(state: GameState, from: Coord, to: Coord): GameState {
  return must(applyMove(state, from, to));
}

export { Player, Rank };
