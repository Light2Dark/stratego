import type { Coord, Rank } from "@stratego/engine";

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

export type RecallMemory = {
  readonly paths: Readonly<Record<string, PiecePath>>;
  readonly movedIds: ReadonlySet<string>;
  readonly revealedRanks: Readonly<Record<string, Rank>>;
  readonly pieceNotes: Readonly<Record<string, string>>;
  readonly gameNote: string;
};

export function emptyRecallMemory(): RecallMemory {
  return {
    paths: {},
    movedIds: new Set(),
    revealedRanks: {},
    pieceNotes: {},
    gameNote: "",
  };
}
