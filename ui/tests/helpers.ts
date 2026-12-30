import {
  BOARD_SIZE,
  Player,
  createEmptyBoard,
  createPiece,
  isLake,
  type Coord,
  type GameState,
  type Player as PlayerId,
  type Rank,
} from "@stratego/engine";

export function playingBoard(
  pieces: ReadonlyArray<{ coord: Coord; owner: PlayerId; rank: Rank; id?: string }>,
  turn: PlayerId = Player.Red,
): GameState {
  const used = new Set<string>();
  for (const p of pieces) {
    if (p.id !== undefined) {
      if (used.has(p.id)) throw new Error(`Duplicate piece id: ${p.id}`);
      used.add(p.id);
    }
  }

  let nextId = 1;
  const alloc = (preferred?: string): string => {
    if (preferred) return preferred;
    let id = `t${nextId++}`;
    while (used.has(id)) id = `t${nextId++}`;
    used.add(id);
    return id;
  };

  const empty = createEmptyBoard();
  const board = empty.map((row, r) =>
    row.map((cell, c) => {
      const match = pieces.find((p) => p.coord.row === r && p.coord.col === c);
      if (!match) return cell;
      if (isLake({ row: r, col: c })) throw new Error("Cannot place on lake");
      return {
        kind: "piece" as const,
        piece: createPiece(alloc(match.id), match.owner, match.rank),
      };
    }),
  );

  if (board.length !== BOARD_SIZE) throw new Error("bad board");

  return {
    phase: "playing",
    board,
    turn,
    setupConfirmed: { [Player.Red]: true, [Player.Blue]: true },
    result: null,
    lastMove: null,
    twoSquareRuns: {},
    nextPieceId: nextId + pieces.length + 1,
  };
}

export { Player };
