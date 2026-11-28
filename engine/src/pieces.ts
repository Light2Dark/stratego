import { Player, Rank, type Piece } from "./types.js";

/** Module-private combat ordering — not display labels. Do not export. */
const COMBAT_STRENGTH: Readonly<Record<Rank, number>> = {
  [Rank.Flag]: 0,
  [Rank.Spy]: 1,
  [Rank.Scout]: 2,
  [Rank.Miner]: 3,
  [Rank.Sergeant]: 4,
  [Rank.Lieutenant]: 5,
  [Rank.Captain]: 6,
  [Rank.Major]: 7,
  [Rank.Colonel]: 8,
  [Rank.General]: 9,
  [Rank.Marshal]: 10,
  [Rank.Bomb]: 11,
};

export function combatStrength(rank: Rank): number {
  return COMBAT_STRENGTH[rank];
}

export const CLASSIC_ARMY: Readonly<Record<Rank, number>> = {
  [Rank.Flag]: 1,
  [Rank.Spy]: 1,
  [Rank.Scout]: 8,
  [Rank.Miner]: 5,
  [Rank.Sergeant]: 4,
  [Rank.Lieutenant]: 4,
  [Rank.Captain]: 4,
  [Rank.Major]: 3,
  [Rank.Colonel]: 2,
  [Rank.General]: 1,
  [Rank.Marshal]: 1,
  [Rank.Bomb]: 6,
};

export const ALL_RANKS: readonly Rank[] = [
  Rank.Flag,
  Rank.Spy,
  Rank.Scout,
  Rank.Miner,
  Rank.Sergeant,
  Rank.Lieutenant,
  Rank.Captain,
  Rank.Major,
  Rank.Colonel,
  Rank.General,
  Rank.Marshal,
  Rank.Bomb,
];

export function isImmobile(rank: Rank): boolean {
  return rank === Rank.Bomb || rank === Rank.Flag;
}

export function isMovable(rank: Rank): boolean {
  return !isImmobile(rank);
}

export function canMoveAnyDistance(rank: Rank): boolean {
  return rank === Rank.Scout;
}

export function createPiece(id: string, owner: Player, rank: Rank): Piece {
  return { id, owner, rank };
}

export function opponentOf(player: Player): Player {
  return player === Player.Red ? Player.Blue : Player.Red;
}

export function armyQuota(rank: Rank): number {
  return CLASSIC_ARMY[rank];
}

export function classicArmyRanks(): Rank[] {
  const ranks: Rank[] = [];
  for (const rank of ALL_RANKS) {
    for (let i = 0; i < CLASSIC_ARMY[rank]; i++) ranks.push(rank);
  }
  return ranks;
}
