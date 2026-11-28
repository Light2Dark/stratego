import {
  Player,
  Rank,
  applyMove,
  autoPlaceClassicArmy,
  confirmSetup,
  createGame,
  createPiece,
  getAllLegalMoves,
  type GameState,
} from "@stratego/engine";
import { describe, expect, it } from "vitest";
import {
  applyMoveToRecall,
  canShowMovementHistory,
  emptyRecallMemory,
  knownRank,
  pathForPiece,
  pieceNoteFor,
  seedRecallFromBoard,
  setGameNote,
  setPieceNote,
  shouldShowMovedMark,
  shouldShowNoteMark,
  type RecallToggles,
} from "../src/recall/index.js";

const togglesOn: RecallToggles = {
  movementHistory: true,
  markMoved: false,
  permanentReveals: false,
  notes: false,
};

function must<T>(result: { ok: true; value: T } | { ok: false; error: { message: string } }): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

function startClassic(): GameState {
  let state = createGame({ startingPlayer: Player.Red });
  state = must(autoPlaceClassicArmy(state, Player.Red));
  state = must(autoPlaceClassicArmy(state, Player.Blue));
  state = must(confirmSetup(state, Player.Red));
  state = must(confirmSetup(state, Player.Blue));
  return state;
}

describe("recall memory — movement history", () => {
  it("seeds one square per piece and returns empty path for unknown ids", () => {
    const state = startClassic();
    const memory = seedRecallFromBoard(state.board);
    const ids = Object.keys(memory.paths);
    expect(ids).toHaveLength(80);
    for (const id of ids) {
      expect(memory.paths[id]?.coords).toHaveLength(1);
      expect(memory.paths[id]?.frozen).toBe(false);
    }
    expect(pathForPiece(memory, "missing")).toEqual([]);
  });

  it("appends destinations and freezes captured pieces on attacker_wins", () => {
    let memory = emptyRecallMemory();
    memory = {
      ...memory,
      paths: {
        p1: { coords: [{ row: 6, col: 0 }], frozen: false },
        p99: { coords: [{ row: 4, col: 0 }], frozen: false },
      },
    };

    memory = applyMoveToRecall(memory, {
      from: { row: 6, col: 0 },
      to: { row: 5, col: 0 },
      mover: createPiece("p1", Player.Red, Rank.Scout),
      combat: null,
    });
    expect(pathForPiece(memory, "p1")).toEqual([
      { row: 6, col: 0 },
      { row: 5, col: 0 },
    ]);
    expect(memory.movedIds.has("p1")).toBe(true);

    memory = applyMoveToRecall(memory, {
      from: { row: 5, col: 0 },
      to: { row: 4, col: 0 },
      mover: createPiece("p1", Player.Red, Rank.Scout),
      combat: {
        kind: "attacker_wins",
        attacker: createPiece("p1", Player.Red, Rank.Scout),
        defender: createPiece("p99", Player.Blue, Rank.Spy),
      },
    });
    const frozenPath = pathForPiece(memory, "p99");
    expect(memory.paths.p99?.frozen).toBe(true);
    expect(memory.paths.p1?.frozen).toBe(false);
    expect(frozenPath).toEqual([{ row: 4, col: 0 }]);
    expect(memory.revealedRanks.p99).toBe(Rank.Spy);

    // Later unrelated move must not mutate the frozen path.
    memory = applyMoveToRecall(memory, {
      from: { row: 6, col: 1 },
      to: { row: 5, col: 1 },
      mover: createPiece("p2", Player.Red, Rank.Miner),
      combat: null,
    });
    expect(pathForPiece(memory, "p99")).toEqual(frozenPath);
    expect(memory.paths.p99?.frozen).toBe(true);
  });

  it("freezes attacker on defender_wins and keeps path unchanged afterward", () => {
    let memory: ReturnType<typeof emptyRecallMemory> = {
      ...emptyRecallMemory(),
      paths: {
        att: { coords: [{ row: 5, col: 0 }, { row: 4, col: 0 }], frozen: false },
        def: { coords: [{ row: 3, col: 0 }], frozen: false },
      },
    };
    memory = applyMoveToRecall(memory, {
      from: { row: 4, col: 0 },
      to: { row: 3, col: 0 },
      mover: createPiece("att", Player.Red, Rank.Scout),
      combat: {
        kind: "defender_wins",
        attacker: createPiece("att", Player.Red, Rank.Scout),
        defender: createPiece("def", Player.Blue, Rank.Marshal),
      },
    });
    const frozen = pathForPiece(memory, "att");
    expect(memory.paths.att?.frozen).toBe(true);
    expect(frozen).toEqual([
      { row: 5, col: 0 },
      { row: 4, col: 0 },
      { row: 3, col: 0 },
    ]);
    expect(memory.paths.def?.frozen).toBe(false);

    memory = applyMoveToRecall(memory, {
      from: { row: 3, col: 0 },
      to: { row: 3, col: 1 },
      mover: createPiece("def", Player.Blue, Rank.Marshal),
      combat: null,
    });
    expect(pathForPiece(memory, "att")).toEqual(frozen);
    expect(memory.paths.att?.frozen).toBe(true);
  });

  it("freezes flag on flag_captured and keeps path unchanged afterward", () => {
    let memory: ReturnType<typeof emptyRecallMemory> = {
      ...emptyRecallMemory(),
      paths: {
        miner: { coords: [{ row: 5, col: 0 }], frozen: false },
        flag: { coords: [{ row: 0, col: 0 }], frozen: false },
      },
    };
    memory = applyMoveToRecall(memory, {
      from: { row: 5, col: 0 },
      to: { row: 0, col: 0 },
      mover: createPiece("miner", Player.Red, Rank.Miner),
      combat: {
        kind: "flag_captured",
        attacker: createPiece("miner", Player.Red, Rank.Miner),
        defender: createPiece("flag", Player.Blue, Rank.Flag),
      },
    });
    const frozenFlag = pathForPiece(memory, "flag");
    expect(memory.paths.flag?.frozen).toBe(true);
    expect(frozenFlag).toEqual([{ row: 0, col: 0 }]);
    expect(memory.paths.miner?.frozen).toBe(false);

    memory = applyMoveToRecall(memory, {
      from: { row: 0, col: 0 },
      to: { row: 0, col: 1 },
      mover: createPiece("miner", Player.Red, Rank.Miner),
      combat: null,
    });
    expect(pathForPiece(memory, "flag")).toEqual(frozenFlag);
  });

  it("does not extend a path already marked frozen", () => {
    const frozenCoords = [{ row: 1, col: 1 }, { row: 1, col: 2 }];
    let memory: ReturnType<typeof emptyRecallMemory> = {
      ...emptyRecallMemory(),
      paths: {
        ghost: { coords: frozenCoords, frozen: true },
      },
      movedIds: new Set(["ghost"]),
    };
    memory = applyMoveToRecall(memory, {
      from: { row: 1, col: 2 },
      to: { row: 1, col: 3 },
      mover: createPiece("ghost", Player.Red, Rank.Scout),
      combat: null,
    });
    expect(pathForPiece(memory, "ghost")).toEqual(frozenCoords);
    expect(memory.paths.ghost?.frozen).toBe(true);
  });

  it("does not crash when freezing a piece with no prior path", () => {
    const memory = applyMoveToRecall(emptyRecallMemory(), {
      from: { row: 1, col: 1 },
      to: { row: 1, col: 2 },
      mover: createPiece("a", Player.Red, Rank.Miner),
      combat: {
        kind: "both_die",
        attacker: createPiece("a", Player.Red, Rank.Miner),
        defender: createPiece("b", Player.Blue, Rank.Miner),
      },
    });
    expect(memory.paths.a?.frozen).toBe(true);
    expect(memory.paths.b?.frozen).toBe(true);
    expect(pathForPiece(memory, "b")).toEqual([]);
  });

  it("gates opponent history behind permanent-reveal toggle + known memory", () => {
    const memory = emptyRecallMemory();
    const own = createPiece("r1", Player.Red, Rank.Scout);
    const opp = createPiece("b1", Player.Blue, Rank.Scout);
    expect(canShowMovementHistory(togglesOn, own, Player.Red, memory)).toBe(true);
    expect(canShowMovementHistory(togglesOn, opp, Player.Red, memory)).toBe(false);
    const known = { ...memory, revealedRanks: { b1: Rank.Scout } };
    expect(canShowMovementHistory(togglesOn, opp, Player.Red, known)).toBe(false);
    expect(
      canShowMovementHistory(
        { ...togglesOn, permanentReveals: true },
        opp,
        Player.Red,
        known,
      ),
    ).toBe(true);
    expect(
      canShowMovementHistory(
        { ...togglesOn, movementHistory: false },
        own,
        Player.Red,
        memory,
      ),
    ).toBe(false);
  });

  it("keeps revealedRanks when permanent-reveals toggle is off", () => {
    let memory = emptyRecallMemory();
    memory = applyMoveToRecall(memory, {
      from: { row: 5, col: 0 },
      to: { row: 4, col: 0 },
      mover: createPiece("att", Player.Red, Rank.Scout),
      combat: {
        kind: "attacker_wins",
        attacker: createPiece("att", Player.Red, Rank.Scout),
        defender: createPiece("def", Player.Blue, Rank.Spy),
      },
    });
    expect(memory.revealedRanks.att).toBe(Rank.Scout);
    expect(memory.revealedRanks.def).toBe(Rank.Spy);
    expect(knownRank(memory, "def", togglesOn)).toBeNull();
    expect(
      knownRank(memory, "def", { ...togglesOn, permanentReveals: true }),
    ).toBe(Rank.Spy);
    expect(
      knownRank(memory, "att", { ...togglesOn, permanentReveals: true }),
    ).toBe(Rank.Scout);
  });

  it("keeps movedIds when mark-moved toggle is off", () => {
    let memory = emptyRecallMemory();
    memory = applyMoveToRecall(memory, {
      from: { row: 6, col: 0 },
      to: { row: 5, col: 0 },
      mover: createPiece("m1", Player.Red, Rank.Scout),
      combat: null,
    });
    expect(memory.movedIds.has("m1")).toBe(true);
    expect(shouldShowMovedMark(togglesOn, memory, "m1")).toBe(false);
    expect(
      shouldShowMovedMark({ ...togglesOn, markMoved: true }, memory, "m1"),
    ).toBe(true);
    expect(
      shouldShowMovedMark({ ...togglesOn, markMoved: true }, memory, "other"),
    ).toBe(false);
  });

  it("records real engine moves into recall paths", () => {
    const state = startClassic();
    let memory = seedRecallFromBoard(state.board);
    const choices = getAllLegalMoves(state, Player.Red);
    const pick = choices.find((c) => c.moves.length > 0);
    if (!pick || !pick.moves[0]) throw new Error("expected a legal red move");
    const from = pick.from;
    const to = pick.moves[0].to;
    const moved = must(applyMove(state, from, to));
    const event = moved.lastMove;
    if (!event) throw new Error("expected lastMove");
    memory = applyMoveToRecall(memory, event);
    const path = pathForPiece(memory, event.mover.id);
    expect(path[0]).toEqual(from);
    expect(path.at(-1)).toEqual(to);
    expect(memory.movedIds.has(event.mover.id)).toBe(true);
  });

  it("stores editable piece and game notes without clearing when toggle is off", () => {
    let memory = emptyRecallMemory();
    memory = setPieceNote(memory, "p1", "  likely scout  ");
    memory = setGameNote(memory, "Protect the left flank");
    // Raw text kept while editing (spaces not stripped mid-keystroke).
    expect(pieceNoteFor(memory, "p1")).toBe("  likely scout  ");
    expect(memory.gameNote).toBe("Protect the left flank");
    expect(shouldShowNoteMark(togglesOn, memory, "p1")).toBe(false);
    expect(
      shouldShowNoteMark({ ...togglesOn, notes: true }, memory, "p1"),
    ).toBe(true);
    memory = setPieceNote(memory, "p1", "   ");
    expect(pieceNoteFor(memory, "p1")).toBe("");
    expect(Object.prototype.hasOwnProperty.call(memory.pieceNotes, "p1")).toBe(
      false,
    );
    memory = setPieceNote(memory, "p2", "x".repeat(200));
    expect(pieceNoteFor(memory, "p2").length).toBe(120);
    memory = setGameNote(memory, "y".repeat(600));
    expect(memory.gameNote.length).toBe(500);
  });

  it("preserves notes when reseeding paths from the board", () => {
    const state = startClassic();
    let memory = emptyRecallMemory();
    memory = setPieceNote(memory, "keep-me", "scout?");
    memory = setGameNote(memory, "left file");
    memory = seedRecallFromBoard(state.board, memory);
    expect(Object.keys(memory.paths).length).toBe(80);
    expect(pieceNoteFor(memory, "keep-me")).toBe("scout?");
    expect(memory.gameNote).toBe("left file");
  });
});
