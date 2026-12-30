import { BOARD_SIZE, isLake, isOrthogonal } from "./board.js";
import { ALL_RANKS } from "./pieces.js";
import {
  Player,
  type Board,
  type Cell,
  type CombatOutcome,
  type Coord,
  type GamePhase,
  type GameResult,
  type GameState,
  type MoveEvent,
  type Piece,
  type Player as PlayerId,
  type Rank as RankId,
  type TwoSquareRun,
} from "./types.js";

export const STATE_VERSION = 1 as const;

export type SerializedGame = GameState & { readonly version: typeof STATE_VERSION };

const PLAYERS = new Set<string>(Object.values(Player));
const RANKS = new Set<string>(ALL_RANKS);
const PHASES = new Set<string>(["setup", "playing", "finished"]);
const WIN_REASONS = new Set<string>(["flag_captured", "no_movable_pieces", "no_legal_moves"]);
const COMBAT_KINDS = new Set<string>([
  "attacker_wins",
  "defender_wins",
  "both_die",
  "flag_captured",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlayer(value: unknown): value is PlayerId {
  return typeof value === "string" && PLAYERS.has(value);
}

function isRank(value: unknown): value is RankId {
  return typeof value === "string" && RANKS.has(value);
}

function isCoord(value: unknown): value is Coord {
  if (!isRecord(value)) return false;
  return (
    typeof value.row === "number" &&
    Number.isInteger(value.row) &&
    typeof value.col === "number" &&
    Number.isInteger(value.col) &&
    value.row >= 0 &&
    value.row < BOARD_SIZE &&
    value.col >= 0 &&
    value.col < BOARD_SIZE
  );
}

function isPiece(value: unknown): value is Piece {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    value.id.length > 0 &&
    isPlayer(value.owner) &&
    isRank(value.rank)
  );
}

function isCell(value: unknown, row: number, col: number): value is Cell {
  if (!isRecord(value) || typeof value.kind !== "string") return false;
  const lake = isLake({ row, col });
  if (value.kind === "lake") return lake && Object.keys(value).length === 1;
  if (lake) return false;
  if (value.kind === "empty") return Object.keys(value).length === 1;
  if (value.kind === "piece") return isPiece(value.piece);
  return false;
}

function isBoard(value: unknown): value is Board {
  if (!Array.isArray(value) || value.length !== BOARD_SIZE) return false;
  const rows = value as unknown[];
  const seenIds = new Set<string>();
  for (let row = 0; row < BOARD_SIZE; row++) {
    const line = rows[row];
    if (!Array.isArray(line) || line.length !== BOARD_SIZE) return false;
    const cells = line as unknown[];
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = cells[col];
      if (!isCell(cell, row, col)) return false;
      if (isRecord(cell) && cell.kind === "piece" && isPiece(cell.piece)) {
        if (seenIds.has(cell.piece.id)) return false;
        seenIds.add(cell.piece.id);
      }
    }
  }
  return true;
}

function isCombat(value: unknown): value is CombatOutcome {
  if (!isRecord(value) || typeof value.kind !== "string" || !COMBAT_KINDS.has(value.kind)) {
    return false;
  }
  return isPiece(value.attacker) && isPiece(value.defender);
}

function isMoveEvent(value: unknown): value is MoveEvent {
  if (!isRecord(value)) return false;
  if (!isCoord(value.from) || !isCoord(value.to) || !isPiece(value.mover)) return false;
  return value.combat === null || isCombat(value.combat);
}

function isGameResult(value: unknown): value is GameResult {
  if (!isRecord(value)) return false;
  return (
    isPlayer(value.winner) && typeof value.reason === "string" && WIN_REASONS.has(value.reason)
  );
}

function isSetupConfirmed(value: unknown): value is Record<PlayerId, boolean> {
  if (!isRecord(value)) return false;
  return (
    typeof value[Player.Red] === "boolean" &&
    typeof value[Player.Blue] === "boolean" &&
    Object.keys(value).length === 2
  );
}

function isTwoSquareRun(value: unknown): value is TwoSquareRun {
  return (
    isRecord(value) &&
    typeof value.pieceId === "string" &&
    value.pieceId.length > 0 &&
    isCoord(value.from) &&
    isCoord(value.to) &&
    isOrthogonal(value.from, value.to) &&
    (value.count === 1 || value.count === 2 || value.count === 3)
  );
}

function isTwoSquareRuns(value: unknown): value is GameState["twoSquareRuns"] {
  return (
    isRecord(value) &&
    Object.entries(value).every(([player, run]) => isPlayer(player) && isTwoSquareRun(run))
  );
}

/** Structural validation for persistence / WASM boundary. */
export function parseGameState(value: unknown): GameState | null {
  if (!isRecord(value)) return null;

  if (value.version !== STATE_VERSION) return null;

  if (!isBoard(value.board)) return null;
  if (typeof value.phase !== "string" || !PHASES.has(value.phase)) return null;
  if (!isPlayer(value.turn)) return null;
  if (!isSetupConfirmed(value.setupConfirmed)) return null;
  if (value.result !== null && !isGameResult(value.result)) return null;
  if (value.lastMove !== null && !isMoveEvent(value.lastMove)) return null;
  let twoSquareRuns: GameState["twoSquareRuns"] = {};
  if (value.twoSquareRuns === undefined) {
    // Older saves only recorded the latest move, so recover the run we can see.
    if (value.lastMove) {
      const { mover, from, to } = value.lastMove;
      if (isOrthogonal(from, to)) {
        twoSquareRuns = { [mover.owner]: { pieceId: mover.id, from, to, count: 1 } };
      }
    }
  } else {
    if (!isTwoSquareRuns(value.twoSquareRuns)) return null;
    twoSquareRuns = value.twoSquareRuns;
  }
  if (
    typeof value.nextPieceId !== "number" ||
    !Number.isSafeInteger(value.nextPieceId) ||
    value.nextPieceId < 1
  ) {
    return null;
  }

  const phase = value.phase as GamePhase;
  if (phase === "finished") {
    if (value.result === null) return null;
  } else if (value.result !== null) {
    return null;
  }

  return {
    phase,
    board: value.board,
    turn: value.turn,
    setupConfirmed: value.setupConfirmed,
    result: value.result,
    lastMove: value.lastMove,
    twoSquareRuns,
    nextPieceId: value.nextPieceId,
  };
}

export function toSerialized(state: GameState): SerializedGame {
  return { ...state, version: STATE_VERSION };
}
