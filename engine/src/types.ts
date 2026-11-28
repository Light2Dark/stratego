/**
 * Engine piece identities — independent of any UI display numbering.
 * Display layers map these to labels (e.g. Marshal→10, Spy→1) later.
 */
export const Rank = {
  Flag: "flag",
  Spy: "spy",
  Scout: "scout",
  Miner: "miner",
  Sergeant: "sergeant",
  Lieutenant: "lieutenant",
  Captain: "captain",
  Major: "major",
  Colonel: "colonel",
  General: "general",
  Marshal: "marshal",
  Bomb: "bomb",
} as const;

export type Rank = (typeof Rank)[keyof typeof Rank];

export const Player = {
  Red: "red",
  Blue: "blue",
} as const;

export type Player = (typeof Player)[keyof typeof Player];

export type Coord = {
  readonly row: number;
  readonly col: number;
};

export type Piece = {
  readonly id: string;
  readonly owner: Player;
  readonly rank: Rank;
};

export type Cell =
  | { readonly kind: "empty" }
  | { readonly kind: "lake" }
  | { readonly kind: "piece"; readonly piece: Piece };

export type Board = ReadonlyArray<ReadonlyArray<Cell>>;

export type GamePhase = "setup" | "playing" | "finished";

export type WinReason = "flag_captured" | "no_movable_pieces";

export type GameResult = {
  readonly winner: Player;
  readonly reason: WinReason;
};

export type CombatOutcome =
  | { readonly kind: "attacker_wins"; readonly attacker: Piece; readonly defender: Piece }
  | { readonly kind: "defender_wins"; readonly attacker: Piece; readonly defender: Piece }
  | { readonly kind: "both_die"; readonly attacker: Piece; readonly defender: Piece }
  | { readonly kind: "flag_captured"; readonly attacker: Piece; readonly defender: Piece };

export type MoveEvent = {
  readonly from: Coord;
  readonly to: Coord;
  readonly mover: Piece;
  readonly combat: CombatOutcome | null;
};

export type GameState = {
  readonly phase: GamePhase;
  readonly board: Board;
  readonly turn: Player;
  /** Players who have confirmed their setup placement. */
  readonly setupConfirmed: Readonly<Record<Player, boolean>>;
  readonly result: GameResult | null;
  readonly lastMove: MoveEvent | null;
  /** Monotonic piece id counter for deterministic ids within a game. */
  readonly nextPieceId: number;
};

export type EngineErrorCode =
  | "out_of_bounds"
  | "lake_square"
  | "occupied"
  | "empty_square"
  | "not_your_piece"
  | "immobile_piece"
  | "illegal_path"
  | "blocked_path"
  | "wrong_phase"
  | "setup_incomplete"
  | "setup_already_confirmed"
  | "invalid_placement_zone"
  | "rank_quota_exceeded"
  | "not_your_turn"
  | "game_over";

export type EngineError = {
  readonly code: EngineErrorCode;
  readonly message: string;
};

export type EngineResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: EngineError };
