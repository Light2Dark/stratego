import { BOARD_SIZE, forEachPiece, getCell, inBounds, isLake } from "./board.js";
import { ALL_RANKS, CLASSIC_ARMY } from "./pieces.js";
import {
  Player,
  type Board,
  type Coord,
  type EngineError,
  type Player as PlayerId,
  type Rank,
} from "./types.js";

/** Blue: rows 0–3; Red: rows 6–9. */
export function setupRows(player: PlayerId): readonly number[] {
  return player === Player.Blue ? [0, 1, 2, 3] : [6, 7, 8, 9];
}

export function isInSetupZone(player: PlayerId, coord: Coord): boolean {
  return inBounds(coord) && !isLake(coord) && setupRows(player).includes(coord.row);
}

export function countRanksOnBoard(board: Board, player: PlayerId): Record<Rank, number> {
  const counts = Object.fromEntries(ALL_RANKS.map((r) => [r, 0])) as Record<Rank, number>;
  forEachPiece(board, (_c, piece) => {
    if (piece.owner === player) counts[piece.rank] += 1;
  });
  return counts;
}

export function totalPiecesForPlayer(board: Board, player: PlayerId): number {
  let n = 0;
  forEachPiece(board, (_c, piece) => {
    if (piece.owner === player) n += 1;
  });
  return n;
}

export function expectedArmySize(): number {
  return Object.values(CLASSIC_ARMY).reduce((a, b) => a + b, 0);
}

export function validatePlacementTarget(
  board: Board,
  player: PlayerId,
  coord: Coord,
): EngineError | null {
  if (!inBounds(coord)) {
    return {
      code: "out_of_bounds",
      message: `Square (${coord.row},${coord.col}) is off the board`,
    };
  }
  if (isLake(coord)) {
    return { code: "lake_square", message: "Cannot place on a lake" };
  }
  if (!isInSetupZone(player, coord)) {
    return {
      code: "invalid_placement_zone",
      message: `${player} may only place in their back four rows`,
    };
  }
  if (getCell(board, coord)?.kind === "piece") {
    return { code: "occupied", message: "Square already occupied" };
  }
  return null;
}

export function validateRankQuota(board: Board, player: PlayerId, rank: Rank): EngineError | null {
  const counts = countRanksOnBoard(board, player);
  if (counts[rank] >= CLASSIC_ARMY[rank]) {
    return {
      code: "rank_quota_exceeded",
      message: `${player} already has the maximum of ${CLASSIC_ARMY[rank]} ${rank}(s)`,
    };
  }
  return null;
}

export function isSetupComplete(board: Board, player: PlayerId): boolean {
  const counts = countRanksOnBoard(board, player);
  if (!ALL_RANKS.every((rank) => counts[rank] === CLASSIC_ARMY[rank])) return false;
  if (totalPiecesForPlayer(board, player) !== expectedArmySize()) return false;

  let allInZone = true;
  forEachPiece(board, (coord, piece) => {
    if (piece.owner === player && !isInSetupZone(player, coord)) allInZone = false;
  });
  return allInZone;
}

export function allSetupSquares(player: PlayerId): Coord[] {
  const coords: Coord[] = [];
  for (const row of setupRows(player)) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const c = { row, col };
      if (!isLake(c)) coords.push(c);
    }
  }
  return coords;
}
