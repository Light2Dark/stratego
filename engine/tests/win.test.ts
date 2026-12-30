import { describe, expect, it } from "vite-plus/test";
import { applyMove, Player, Rank } from "../src/index.js";
import { move, playingBoard } from "./helpers.js";

describe("win conditions", () => {
  it("capturing the Flag wins (locked)", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        // Give Blue a movable piece so loss isn't via no-movable
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Marshal },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Marshal },
      ],
      Player.Red,
    );
    const next = move(state, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(next.phase).toBe("finished");
    expect(next.result).toEqual({ winner: Player.Red, reason: "flag_captured" });
    expect(next.lastMove?.combat?.kind).toBe("flag_captured");
  });

  it("player with no movable pieces loses (locked)", () => {
    // Blue has only Flag + Bomb; Red attacks... actually no movable means
    // after Red's move, if Blue has no movable pieces left, Red wins.
    const state = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 0, col: 1 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Marshal },
      ],
      Player.Red,
    );
    const next = move(state, { row: 8, col: 0 }, { row: 7, col: 0 });
    expect(next.phase).toBe("finished");
    expect(next.result).toEqual({ winner: Player.Red, reason: "no_movable_pieces" });
  });

  it("losing last movable piece in combat causes no_movable_pieces loss", () => {
    // Blue's only movable is a Scout; Red Marshal attacks and wins → Blue has only Flag
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Marshal },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const next = move(state, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(next.phase).toBe("finished");
    expect(next.result).toEqual({ winner: Player.Red, reason: "no_movable_pieces" });
  });

  it("both_die leaving opponent with no movables awards win", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Captain },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Captain },
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const next = move(state, { row: 5, col: 0 }, { row: 4, col: 0 });
    expect(next.lastMove?.combat?.kind).toBe("both_die");
    expect(next.phase).toBe("finished");
    expect(next.result).toEqual({ winner: Player.Red, reason: "no_movable_pieces" });
  });

  it("rejects moves after game over", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Marshal },
        { coord: { row: 9, col: 9 }, owner: Player.Red, rank: Rank.Marshal },
      ],
      Player.Red,
    );
    const finished = move(state, { row: 5, col: 0 }, { row: 4, col: 0 });
    const again = applyMove(finished, { row: 4, col: 0 }, { row: 3, col: 0 });
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.error.code).toBe("game_over");
  });
});
