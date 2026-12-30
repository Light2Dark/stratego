import { CLASSIC_ARMY, Player, type Coord, type Rank } from "@stratego/engine";

/** Independent perfect-recall presentation toggles — all off by default. */
export type RecallToggles = {
  readonly movementHistory: boolean;
  readonly markMoved: boolean;
  readonly permanentReveals: boolean;
  readonly notes: boolean;
};

export const DEFAULT_RECALL_TOGGLES: RecallToggles = {
  movementHistory: false,
  markMoved: false,
  permanentReveals: false,
  notes: false,
};

export type PiecePath = {
  /** Squares occupied this game, oldest → newest (includes starting square). */
  readonly coords: readonly Coord[];
  /** True after the piece was captured/removed — path retained but not extended. */
  readonly frozen: boolean;
};

export type MoveMarkData = {
  readonly from: Coord;
  readonly to: Coord;
  readonly combat: boolean;
};

export type RecallMemory = {
  readonly remaining: Readonly<Record<Player, Readonly<Record<Rank, number>>>>;
  readonly lastMoves: Readonly<Partial<Record<Player, MoveMarkData>>>;
  readonly paths: Readonly<Record<string, PiecePath>>;
  readonly movedIds: ReadonlySet<string>;
  readonly revealedRanks: Readonly<Record<string, Rank>>;
  readonly pieceNotes: Readonly<Record<string, string>>;
  readonly gameNote: string;
};

export function emptyRecallMemory(): RecallMemory {
  return {
    remaining: { [Player.Red]: CLASSIC_ARMY, [Player.Blue]: CLASSIC_ARMY },
    lastMoves: {},
    paths: {},
    movedIds: new Set(),
    revealedRanks: {},
    pieceNotes: {},
    gameNote: "",
  };
}
