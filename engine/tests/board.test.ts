import { describe, expect, it } from "vite-plus/test";
import {
  BOARD_SIZE,
  LAKE_COORDS,
  createEmptyBoard,
  getCell,
  inBounds,
  isLake,
} from "../src/index.js";

/** Classic lake layout — independent of implementation constant. */
const EXPECTED_LAKES = [
  { row: 4, col: 2 },
  { row: 4, col: 3 },
  { row: 5, col: 2 },
  { row: 5, col: 3 },
  { row: 4, col: 6 },
  { row: 4, col: 7 },
  { row: 5, col: 6 },
  { row: 5, col: 7 },
] as const;

describe("board", () => {
  it("is 10×10", () => {
    const board = createEmptyBoard();
    expect(BOARD_SIZE).toBe(10);
    expect(board).toHaveLength(10);
    expect(board.every((row) => row.length === 10)).toBe(true);
  });

  it("places classic lakes at rows 4–5, cols 2–3 and 6–7", () => {
    expect(LAKE_COORDS).toEqual(EXPECTED_LAKES);
    const board = createEmptyBoard();
    for (const c of EXPECTED_LAKES) {
      expect(isLake(c)).toBe(true);
      expect(getCell(board, c)?.kind).toBe("lake");
    }
    expect(isLake({ row: 4, col: 0 })).toBe(false);
    expect(isLake({ row: 0, col: 0 })).toBe(false);
    expect(isLake({ row: 4, col: 4 })).toBe(false);
  });

  it("bounds checks", () => {
    expect(inBounds({ row: 0, col: 0 })).toBe(true);
    expect(inBounds({ row: 9, col: 9 })).toBe(true);
    expect(inBounds({ row: -1, col: 0 })).toBe(false);
    expect(inBounds({ row: 0, col: 10 })).toBe(false);
    expect(inBounds({ row: 1.5, col: 0 })).toBe(false);
  });
});
