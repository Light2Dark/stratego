import { Rank, type Rank as RankId } from "@stratego/engine";

/**
 * Soft material weights for move scoring (not combat resolution).
 * Higher = more valuable to capture / painful to lose.
 */
export const MATERIAL: Readonly<Record<RankId, number>> = {
  [Rank.Flag]: 1000,
  [Rank.Spy]: 8,
  [Rank.Scout]: 3,
  [Rank.Miner]: 6,
  [Rank.Sergeant]: 4,
  [Rank.Lieutenant]: 5,
  [Rank.Captain]: 6,
  [Rank.Major]: 8,
  [Rank.Colonel]: 10,
  [Rank.General]: 14,
  [Rank.Marshal]: 20,
  [Rank.Bomb]: 7,
};
