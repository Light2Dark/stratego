import {
  forEachPiece,
  type Board,
  type Coord,
  type MoveEvent,
  type Piece,
  type Player as PlayerId,
  type Rank,
} from "@stratego/engine";
import {
  emptyRecallMemory,
  type PiecePath,
  type RecallMemory,
  type RecallToggles,
} from "./types.js";

/** Seeds movement paths from the board; preserves prior notes when provided. */
export function seedRecallFromBoard(board: Board, prior?: RecallMemory): RecallMemory {
  const paths: Record<string, PiecePath> = {};
  forEachPiece(board, (coord, piece) => {
    paths[piece.id] = { coords: [coord], frozen: false };
  });
  return {
    ...emptyRecallMemory(),
    paths,
    pieceNotes: prior?.pieceNotes ?? {},
    gameNote: prior?.gameNote ?? "",
  };
}

export function applyMoveToRecall(memory: RecallMemory, event: MoveEvent): RecallMemory {
  const paths = { ...memory.paths };
  const moverId = event.mover.id;
  const existing = paths[moverId];

  // Frozen paths are retained for inspection history but never extended.
  if (existing?.frozen) return memory;

  const prior = existing?.coords ?? [];
  const nextCoords =
    prior.length === 0 ? [event.from, event.to] : [...prior, event.to];
  paths[moverId] = { coords: nextCoords, frozen: false };

  const movedIds = new Set(memory.movedIds);
  movedIds.add(moverId);

  const revealedRanks = { ...memory.revealedRanks };
  if (event.combat) {
    revealedRanks[event.combat.attacker.id] = event.combat.attacker.rank;
    revealedRanks[event.combat.defender.id] = event.combat.defender.rank;
    freezeRemoved(paths, event);
  }

  return {
    ...memory,
    paths,
    movedIds,
    revealedRanks,
  };
}

function freezeRemoved(paths: Record<string, PiecePath>, event: MoveEvent): void {
  const combat = event.combat;
  if (!combat) return;
  const remove = (id: string) => {
    const path = paths[id];
    if (!path) {
      paths[id] = { coords: [], frozen: true };
      return;
    }
    paths[id] = { ...path, frozen: true };
  };

  switch (combat.kind) {
    case "attacker_wins":
    case "flag_captured":
      remove(combat.defender.id);
      break;
    case "defender_wins":
      remove(combat.attacker.id);
      break;
    case "both_die":
      remove(combat.attacker.id);
      remove(combat.defender.id);
      break;
  }
}

/**
 * Own pieces always when the history toggle is on.
 * Opponent paths only when permanent-reveal display is on and that piece is known.
 */
export function canShowMovementHistory(
  toggles: RecallToggles,
  piece: Piece,
  human: PlayerId,
  memory: RecallMemory,
): boolean {
  if (!toggles.movementHistory) return false;
  if (piece.owner === human) return true;
  if (!toggles.permanentReveals) return false;
  return Object.prototype.hasOwnProperty.call(memory.revealedRanks, piece.id);
}

export function pathForPiece(memory: RecallMemory, pieceId: string): readonly Coord[] {
  return memory.paths[pieceId]?.coords ?? [];
}

/** Display-only: underlying `movedIds` persist when the toggle is off. */
export function shouldShowMovedMark(
  toggles: RecallToggles,
  memory: RecallMemory,
  pieceId: string,
): boolean {
  return toggles.markMoved && memory.movedIds.has(pieceId);
}

export function setPieceNote(memory: RecallMemory, pieceId: string, note: string): RecallMemory {
  // Keep raw text while editing so spaces are not stripped mid-keystroke.
  // Trim only to decide whether the note is empty (delete).
  if (note.trim().length === 0) {
    const pieceNotes = Object.fromEntries(
      Object.entries(memory.pieceNotes).filter(([id]) => id !== pieceId),
    );
    return { ...memory, pieceNotes };
  }
  return {
    ...memory,
    pieceNotes: { ...memory.pieceNotes, [pieceId]: note.slice(0, 120) },
  };
}

export function setGameNote(memory: RecallMemory, note: string): RecallMemory {
  return { ...memory, gameNote: note.slice(0, 500) };
}

/** Display-only: underlying piece notes persist when the toggle is off. */
export function shouldShowNoteMark(
  toggles: RecallToggles,
  memory: RecallMemory,
  pieceId: string,
): boolean {
  if (!toggles.notes) return false;
  const note = memory.pieceNotes[pieceId];
  return note !== undefined && note.trim().length > 0;
}

export function pieceNoteFor(memory: RecallMemory, pieceId: string): string {
  return memory.pieceNotes[pieceId] ?? "";
}

export function knownRank(
  memory: RecallMemory,
  pieceId: string,
  toggles: RecallToggles,
): Rank | null {
  if (!toggles.permanentReveals) return null;
  return memory.revealedRanks[pieceId] ?? null;
}
