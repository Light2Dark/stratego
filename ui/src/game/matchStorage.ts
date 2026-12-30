import {
  ALL_RANKS,
  Player,
  deserializeGame,
  serializeGame,
  type Coord,
  type Player as PlayerId,
  type Rank as RankId,
} from "@stratego/engine";
import type { RecallMemory } from "../recall/index.js";
import type { Session } from "./session.js";

const storageKey = "stratego.match.v1";

type StoredRecall = {
  remaining: RecallMemory["remaining"];
  lastMoves: RecallMemory["lastMoves"];
  paths: RecallMemory["paths"];
  movedIds: string[];
  revealedRanks: RecallMemory["revealedRanks"];
  pieceNotes: RecallMemory["pieceNotes"];
  gameNote: string;
};

type StoredMatch = {
  human: PlayerId;
  state: string;
  recall: StoredRecall;
};

export type SavedMatch = {
  session: Session;
  recall: RecallMemory;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlayer(value: unknown): value is PlayerId {
  return value === Player.Red || value === Player.Blue;
}

function isRank(value: unknown): value is RankId {
  return typeof value === "string" && (ALL_RANKS as readonly string[]).includes(value);
}

function isCoord(value: unknown): value is Coord {
  if (!isRecord(value)) return false;
  return (
    typeof value.row === "number" &&
    Number.isInteger(value.row) &&
    typeof value.col === "number" &&
    Number.isInteger(value.col)
  );
}

function isCounts(value: unknown): value is Record<RankId, number> {
  return (
    isRecord(value) &&
    ALL_RANKS.every((rank) => typeof value[rank] === "number" && value[rank] >= 0)
  );
}

function parseRecall(value: unknown): RecallMemory | null {
  if (!isRecord(value)) return null;
  const { remaining, lastMoves, paths, movedIds, revealedRanks, pieceNotes, gameNote } = value;
  if (
    !isRecord(remaining) ||
    !isCounts(remaining[Player.Red]) ||
    !isCounts(remaining[Player.Blue]) ||
    !isRecord(lastMoves) ||
    !isRecord(paths) ||
    !Array.isArray(movedIds) ||
    !movedIds.every((id): id is string => typeof id === "string") ||
    !isRecord(revealedRanks) ||
    !Object.values(revealedRanks).every(isRank) ||
    !isRecord(pieceNotes) ||
    !Object.values(pieceNotes).every((note): note is string => typeof note === "string") ||
    typeof gameNote !== "string"
  ) {
    return null;
  }

  for (const [owner, mark] of Object.entries(lastMoves)) {
    if (
      !isPlayer(owner) ||
      !isRecord(mark) ||
      !isCoord(mark.from) ||
      !isCoord(mark.to) ||
      typeof mark.combat !== "boolean"
    ) {
      return null;
    }
  }

  for (const [id, path] of Object.entries(paths)) {
    if (
      id.length === 0 ||
      !isRecord(path) ||
      !Array.isArray(path.coords) ||
      !path.coords.every(isCoord) ||
      typeof path.frozen !== "boolean"
    ) {
      return null;
    }
  }

  return {
    remaining: remaining as RecallMemory["remaining"],
    lastMoves: lastMoves,
    paths: paths as RecallMemory["paths"],
    movedIds: new Set(movedIds),
    revealedRanks: revealedRanks as RecallMemory["revealedRanks"],
    pieceNotes: pieceNotes as RecallMemory["pieceNotes"],
    gameNote,
  };
}

export function loadMatch(): SavedMatch | null {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isPlayer(parsed.human) || typeof parsed.state !== "string") {
      return null;
    }
    const state = deserializeGame(parsed.state);
    const recall = parseRecall(parsed.recall);
    if (!state.ok || !recall) return null;
    return {
      session: { human: parsed.human, state: state.value, mode: state.value.phase },
      recall,
    };
  } catch {
    return null;
  }
}

export function saveMatch(session: Session, recall: RecallMemory): void {
  try {
    const stored: StoredMatch = {
      human: session.human,
      state: serializeGame(session.state),
      recall: {
        remaining: recall.remaining,
        lastMoves: recall.lastMoves,
        paths: recall.paths,
        movedIds: [...recall.movedIds],
        revealedRanks: recall.revealedRanks,
        pieceNotes: recall.pieceNotes,
        gameNote: recall.gameNote,
      },
    };
    sessionStorage.setItem(storageKey, JSON.stringify(stored));
  } catch {
    // The match still runs when storage is unavailable or full.
  }
}

export function clearMatch(): void {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage access failures.
  }
}
