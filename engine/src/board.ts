import type { Board, Cell, Coord, Piece } from "./types.js";

export const BOARD_SIZE = 10;

/** Classic lakes: two 2×2 blocks in rows 4–5. */
export const LAKE_COORDS: readonly Coord[] = [
  { row: 4, col: 2 },
  { row: 4, col: 3 },
  { row: 5, col: 2 },
  { row: 5, col: 3 },
  { row: 4, col: 6 },
  { row: 4, col: 7 },
  { row: 5, col: 6 },
  { row: 5, col: 7 },
];

const lakeKeys: ReadonlySet<string> = new Set(LAKE_COORDS.map(coordKey));

export function coordKey(c: Coord): string {
  return `${c.row},${c.col}`;
}

export function coordsEqual(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function inBounds(c: Coord): boolean {
  return (
    Number.isInteger(c.row) &&
    Number.isInteger(c.col) &&
    c.row >= 0 &&
    c.row < BOARD_SIZE &&
    c.col >= 0 &&
    c.col < BOARD_SIZE
  );
}

export function isLake(c: Coord): boolean {
  return lakeKeys.has(coordKey(c));
}

export function isOrthogonal(from: Coord, to: Coord): boolean {
  const dRow = to.row - from.row;
  const dCol = to.col - from.col;
  return (dRow === 0) !== (dCol === 0);
}

export function manhattan(from: Coord, to: Coord): number {
  return Math.abs(to.row - from.row) + Math.abs(to.col - from.col);
}

export function createEmptyBoard(): Board {
  const rows: Cell[][] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    const cells: Cell[] = [];
    for (let col = 0; col < BOARD_SIZE; col++) {
      cells.push(isLake({ row, col }) ? { kind: "lake" } : { kind: "empty" });
    }
    rows.push(cells);
  }
  return rows;
}

export function getCell(board: Board, c: Coord): Cell | undefined {
  if (!inBounds(c)) return undefined;
  return board[c.row]?.[c.col];
}

export function setCell(board: Board, c: Coord, cell: Cell): Board {
  return board.map((row, r) =>
    r === c.row ? row.map((existing, col) => (col === c.col ? cell : existing)) : row,
  );
}

export function placePieceOnBoard(board: Board, c: Coord, piece: Piece): Board {
  return setCell(board, c, { kind: "piece", piece });
}

export function clearCell(board: Board, c: Coord): Board {
  return setCell(board, c, isLake(c) ? { kind: "lake" } : { kind: "empty" });
}

export function findPiece(board: Board, pieceId: string): Coord | null {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = board[row]?.[col];
      if (cell?.kind === "piece" && cell.piece.id === pieceId) {
        return { row, col };
      }
    }
  }
  return null;
}

export function forEachPiece(board: Board, fn: (coord: Coord, piece: Piece) => void): void {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = board[row]?.[col];
      if (cell?.kind === "piece") fn({ row, col }, cell.piece);
    }
  }
}

export const ORTHOGONAL_DELTAS: readonly Coord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];
