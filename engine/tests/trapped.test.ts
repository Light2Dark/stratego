import { describe, expect, it } from "vite-plus/test";
import { applyMove, getAllLegalMoves, hasLegalMoves, Player, Rank } from "../src/index.js";
import { playingBoard } from "./helpers.js";

describe("no legal moves (trapped)", () => {
  it("trapped player loses with reason no_legal_moves", () => {
    const state = playingBoard(
      [
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 0, col: 1 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 1, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Marshal },
      ],
      Player.Red,
    );

    const result = applyMove(state, { row: 9, col: 0 }, { row: 8, col: 0 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.phase).toBe("finished");
    expect(result.value.result).toEqual({
      winner: Player.Red,
      reason: "no_legal_moves",
    });
  });

  it("hasLegalMoves and getAllLegalMoves agree off-turn", () => {
    const open = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 1, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );
    expect(hasLegalMoves(open, Player.Red)).toBe(true);
    expect(hasLegalMoves(open, Player.Blue)).toBe(true);
    expect(getAllLegalMoves(open, Player.Blue).length).toBeGreaterThan(0);
    expect(getAllLegalMoves(open, Player.Blue).some((e) => e.from.row === 1)).toBe(true);
  });
});
