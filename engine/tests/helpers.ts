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

export function playingBoard(
  pieces: ReadonlyArray<{ coord: Coord; owner: PlayerType; rank: RankType; id?: string }>,
  turn: PlayerType = Player.Red,
): GameState {
  const used = new Set<string>();
  for (const p of pieces) {
    if (p.id !== undefined) {
      if (used.has(p.id)) throw new Error(`Duplicate piece id: ${p.id}`);
      used.add(p.id);
    }
  }

  let board = createEmptyBoard();
  let nextId = 1;
  const allocId = (): string => {
    let id = `t${nextId++}`;
    while (used.has(id)) id = `t${nextId++}`;
    used.add(id);
    return id;
  };

  for (const p of pieces) {
    const id = p.id ?? allocId();
    if (p.id !== undefined) used.add(p.id);
    board = placePieceOnBoard(board, p.coord, createPiece(id, p.owner, p.rank));
  }

  return {
    phase: "playing",
    board,
    turn,
    setupConfirmed: { [Player.Red]: true, [Player.Blue]: true },
    result: null,
    lastMove: null,
    twoSquareRuns: {},
    nextPieceId: nextId,
  };
}

export function pieceAt(state: GameState, coord: Coord): Piece | null {
  const cell = state.board[coord.row]?.[coord.col];
  return cell?.kind === "piece" ? cell.piece : null;
}

export function move(state: GameState, from: Coord, to: Coord): GameState {
  return must(applyMove(state, from, to));
}

export { Player, Rank };
