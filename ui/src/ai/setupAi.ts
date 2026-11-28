import {
  Player,
  Rank,
  allSetupSquares,
  classicArmyRanks,
  getCell,
  placePiece,
  type Coord,
  type GameState,
  type Player as PlayerId,
  type Rank as RankId,
} from "@stratego/engine";
import type { SetupAi } from "./types.js";

function shuffleInPlace(items: unknown[]): void {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = items[i];
    const b = items[j];
    if (a === undefined || b === undefined) continue;
    items[i] = b;
    items[j] = a;
  }
}

function backRow(player: PlayerId): number {
  return player === Player.Blue ? 0 : 9;
}

function frontRows(player: PlayerId): number[] {
  return player === Player.Blue ? [3, 2] : [6, 7];
}

function depthRows(player: PlayerId): number[] {
  return player === Player.Blue ? [1, 0] : [8, 9];
}

type Role = "flag" | "bomb" | "officer" | "miner" | "scout" | "spy" | "other";

function roleOf(rank: RankId): Role {
  switch (rank) {
    case Rank.Flag:
      return "flag";
    case Rank.Bomb:
      return "bomb";
    case Rank.Marshal:
    case Rank.General:
    case Rank.Colonel:
    case Rank.Major:
    case Rank.Captain:
      return "officer";
    case Rank.Miner:
      return "miner";
    case Rank.Scout:
      return "scout";
    case Rank.Spy:
      return "spy";
    default:
      return "other";
  }
}

function neighbors(coord: Coord): Coord[] {
  return [
    { row: coord.row - 1, col: coord.col },
    { row: coord.row + 1, col: coord.col },
    { row: coord.row, col: coord.col - 1 },
    { row: coord.row, col: coord.col + 1 },
  ];
}

/**
 * Cheap classic-ish setup: flag on the back row, bombs nearby, officers forward,
 * with shuffle inside role buckets so games are not identical.
 */
export function placeHeuristicArmy(state: GameState, player: PlayerId): GameState | null {
  const empty = allSetupSquares(player).filter(
    (c) => getCell(state.board, c)?.kind === "empty",
  );
  const ranks = classicArmyRanks();
  if (empty.length < ranks.length) return null;

  const byRole: Record<Role, RankId[]> = {
    flag: [],
    bomb: [],
    officer: [],
    miner: [],
    scout: [],
    spy: [],
    other: [],
  };
  for (const rank of ranks) {
    byRole[roleOf(rank)].push(rank);
  }
  for (const list of Object.values(byRole)) shuffleInPlace(list);

  const available = [...empty];
  shuffleInPlace(available);
  const taken = new Set<string>();
  const placements: Array<{ coord: Coord; rank: RankId }> = [];

  const take = (coord: Coord | undefined): Coord | null => {
    if (!coord) return null;
    const key = `${coord.row},${coord.col}`;
    if (taken.has(key)) return null;
    const idx = available.findIndex((c) => c.row === coord.row && c.col === coord.col);
    if (idx < 0) return null;
    available.splice(idx, 1);
    taken.add(key);
    return coord;
  };

  const takeFrom = (preds: Array<(c: Coord) => boolean>): Coord | null => {
    for (const pred of preds) {
      const candidates = available.filter(pred);
      if (candidates.length === 0) continue;
      shuffleInPlace(candidates);
      const picked = take(candidates[0]);
      if (picked) return picked;
    }
    return take(available[0]);
  };

  const back = backRow(player);
  const flagCoord = takeFrom([
    (c) => c.row === back && (c.col <= 2 || c.col >= 7),
    (c) => c.row === back,
    (c) => depthRows(player).includes(c.row),
  ]);
  const flag = byRole.flag.pop();
  if (!flagCoord || !flag) return null;
  placements.push({ coord: flagCoord, rank: flag });

  // Surround flag with bombs first.
  const flagAdj = neighbors(flagCoord).filter((c) =>
    available.some((a) => a.row === c.row && a.col === c.col),
  );
  shuffleInPlace(flagAdj);
  while (byRole.bomb.length > 0 && flagAdj.length > 0) {
    const bomb = byRole.bomb.pop();
    const coord = take(flagAdj.pop());
    if (!bomb || !coord) break;
    placements.push({ coord, rank: bomb });
  }

  while (byRole.bomb.length > 0) {
    const bomb = byRole.bomb.pop();
    const coord = takeFrom([
      (c) => depthRows(player).includes(c.row),
      () => true,
    ]);
    if (!bomb || !coord) break;
    placements.push({ coord, rank: bomb });
  }

  const placeBucket = (bucket: RankId[], prefs: Array<(c: Coord) => boolean>): boolean => {
    while (bucket.length > 0) {
      const rank = bucket.pop();
      const coord = takeFrom(prefs);
      if (!rank || !coord) return false;
      placements.push({ coord, rank });
    }
    return true;
  };

  if (
    !placeBucket(byRole.officer, [
      (c) => frontRows(player).includes(c.row),
      (c) => !depthRows(player).includes(c.row),
      () => true,
    ])
  ) {
    return null;
  }

  if (
    !placeBucket(byRole.miner, [
      (c) => frontRows(player).includes(c.row) || depthRows(player).includes(c.row),
      () => true,
    ])
  ) {
    return null;
  }

  if (
    !placeBucket(byRole.scout, [
      (c) => frontRows(player).includes(c.row),
      () => true,
    ])
  ) {
    return null;
  }

  if (
    !placeBucket(byRole.spy, [
      (c) => depthRows(player).includes(c.row) || frontRows(player).includes(c.row),
      () => true,
    ])
  ) {
    return null;
  }

  if (!placeBucket(byRole.other, [() => true])) return null;

  if (placements.length !== ranks.length) return null;

  let next = state;
  for (const { coord, rank } of placements) {
    const result = placePiece(next, player, coord, rank);
    if (!result.ok) return null;
    next = result.value;
  }
  return next;
}

/** Fully shuffled legal placement — baseline / fallback. */
export function placeShuffledArmy(state: GameState, player: PlayerId): GameState | null {
  const ranks = classicArmyRanks();
  shuffleInPlace(ranks);
  const coords = allSetupSquares(player).filter(
    (c) => getCell(state.board, c)?.kind === "empty",
  );
  shuffleInPlace(coords);
  if (coords.length < ranks.length) return null;

  let next = state;
  for (let i = 0; i < ranks.length; i += 1) {
    const coord = coords[i];
    const rank = ranks[i];
    if (!coord || !rank) return null;
    const result = placePiece(next, player, coord, rank);
    if (!result.ok) return null;
    next = result.value;
  }
  return next;
}

export const heuristicSetupAi: SetupAi = {
  name: "heuristic-setup",
  placeArmy: placeHeuristicArmy,
};

export const shuffledSetupAi: SetupAi = {
  name: "shuffled-setup",
  placeArmy: placeShuffledArmy,
};
