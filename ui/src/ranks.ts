import { Rank, type Rank as RankId } from "@stratego/engine";

export type LabelScheme = "default" | "alternate";

/** Default: 10 = Marshal … 1 = Spy, B = Bomb, F = Flag. */
const DEFAULT_LABELS: Readonly<Record<RankId, string>> = {
  [Rank.Marshal]: "10",
  [Rank.General]: "9",
  [Rank.Colonel]: "8",
  [Rank.Major]: "7",
  [Rank.Captain]: "6",
  [Rank.Lieutenant]: "5",
  [Rank.Sergeant]: "4",
  [Rank.Miner]: "3",
  [Rank.Scout]: "2",
  [Rank.Spy]: "1",
  [Rank.Bomb]: "B",
  [Rank.Flag]: "F",
};

/** Alternate: 1 = Marshal … Spy = S (classic European numbering). */
const ALTERNATE_LABELS: Readonly<Record<RankId, string>> = {
  [Rank.Marshal]: "1",
  [Rank.General]: "2",
  [Rank.Colonel]: "3",
  [Rank.Major]: "4",
  [Rank.Captain]: "5",
  [Rank.Lieutenant]: "6",
  [Rank.Sergeant]: "7",
  [Rank.Miner]: "8",
  [Rank.Scout]: "9",
  [Rank.Spy]: "S",
  [Rank.Bomb]: "B",
  [Rank.Flag]: "F",
};

const NAMES: Readonly<Record<RankId, string>> = {
  [Rank.Marshal]: "Marshal",
  [Rank.General]: "General",
  [Rank.Colonel]: "Colonel",
  [Rank.Major]: "Major",
  [Rank.Captain]: "Captain",
  [Rank.Lieutenant]: "Lieutenant",
  [Rank.Sergeant]: "Sergeant",
  [Rank.Miner]: "Miner",
  [Rank.Scout]: "Scout",
  [Rank.Spy]: "Spy",
  [Rank.Bomb]: "Bomb",
  [Rank.Flag]: "Flag",
};

export function rankLabel(rank: RankId, scheme: LabelScheme): string {
  return (scheme === "default" ? DEFAULT_LABELS : ALTERNATE_LABELS)[rank];
}

export function rankName(rank: RankId): string {
  return NAMES[rank];
}

/** Tray / setup order: strongest first, then bomb/flag. */
export const SETUP_RANK_ORDER: readonly RankId[] = [
  Rank.Marshal,
  Rank.General,
  Rank.Colonel,
  Rank.Major,
  Rank.Captain,
  Rank.Lieutenant,
  Rank.Sergeant,
  Rank.Miner,
  Rank.Scout,
  Rank.Spy,
  Rank.Bomb,
  Rank.Flag,
];
