import { BOARD_SIZE, type Coord } from "@stratego/engine";

function rotate180(coord: Coord): Coord {
  return { row: BOARD_SIZE - 1 - coord.row, col: BOARD_SIZE - 1 - coord.col };
}

/** 180° rotation is its own inverse, so display and board mappings are identical. */
export function toDisplay(coord: Coord, flipped: boolean): Coord {
  return flipped ? rotate180(coord) : coord;
}

export function toBoard(coord: Coord, flipped: boolean): Coord {
  return flipped ? rotate180(coord) : coord;
}
