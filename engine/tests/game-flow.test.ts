import { describe, expect, it } from "vitest";
import {
  Player,
  Rank,
  COMBAT_STRENGTH,
  deserializeGame,
  getAllLegalMoves,
  getLegalMoves,
  serializeGame,
} from "../src/index.js";
import { move, must, pieceAt, playingBoard, startClassicGame } from "./helpers.js";

describe("game flow and API boundary", () => {
  it("starts a full classic game with legal moves available", () => {
    const state = startClassicGame();
    expect(state.phase).toBe("playing");
    const all = getAllLegalMoves(state, Player.Red);
    expect(all.length).toBeGreaterThan(0);
  });

  it("Spy vs Marshal combat through applyMove respects attack direction", () => {
    const spyAttacks = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Spy },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Marshal },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const a = move(spyAttacks, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(pieceAt(a, { row: 4, col: 0 })?.rank).toBe(Rank.Spy);
    expect(a.lastMove?.combat?.kind).toBe("attacker_wins");

    const marshalAttacks = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Marshal },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Spy },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const b = move(marshalAttacks, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(pieceAt(b, { row: 4, col: 0 })?.rank).toBe(Rank.Marshal);
  });

  it("Miner vs Bomb through applyMove", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Miner },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const next = move(state, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(pieceAt(next, { row: 4, col: 0 })?.rank).toBe(Rank.Miner);
  });

  it("non-Miner dies on Bomb through applyMove", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.General },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const next = move(state, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(pieceAt(next, { row: 4, col: 0 })?.rank).toBe(Rank.Bomb);
    expect(pieceAt(next, { row: 5, col: 0 })).toBeNull();
  });

  it("serialize/deserialize round-trips state", () => {
    const state = startClassicGame();
    const first = getAllLegalMoves(state)[0];
    const firstMove = first?.moves[0];
    expect(first && firstMove).toBeTruthy();
    if (!first || !firstMove) return;
    const after = move(state, first.from, firstMove.to);
    const restored = must(deserializeGame(serializeGame(after)));
    expect(restored.phase).toBe(after.phase);
    expect(restored.turn).toBe(after.turn);
    expect(restored.board).toEqual(after.board);
  });

  it("engine identities are semantic ranks, not display numbers", () => {
    // Display layer later maps Marshal→10, Spy→1; engine uses Rank enum.
    expect(Rank.Marshal).toBe("marshal");
    expect(Rank.Spy).toBe("spy");
    expect(COMBAT_STRENGTH[Rank.Marshal]).toBe(10);
    expect(COMBAT_STRENGTH[Rank.Spy]).toBe(1);
    // Strength numbers are internal — API consumers should use Rank, not these ints as labels.
    expect(typeof Rank.Scout).toBe("string");
  });

  it("turns alternate after non-winning moves", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 1, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Marshal },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Marshal },
      ],
      Player.Red,
    );
    const mid = move(state, { row: 8, col: 0 }, { row: 7, col: 0 });
    expect(mid.turn).toBe(Player.Blue);
    expect(mid.phase).toBe("playing");
    const end = move(mid, { row: 1, col: 0 }, { row: 2, col: 0 });
    expect(end.turn).toBe(Player.Red);
  });

  it("getLegalMoves empty for wrong turn piece", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 1, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );
    expect(getLegalMoves(state, { row: 1, col: 0 })).toHaveLength(0);
  });
});
