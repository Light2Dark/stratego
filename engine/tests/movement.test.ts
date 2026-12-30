import { describe, expect, it } from "vite-plus/test";
import { applyMove, getLegalMoves, Player, Rank } from "../src/index.js";
import { move, pieceAt, playingBoard } from "./helpers.js";

describe("movement and immobility", () => {
  it("Bomb and Flag cannot move", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Bomb },
        { coord: { row: 8, col: 1 }, owner: Player.Red, rank: Rank.Flag },
        { coord: { row: 8, col: 2 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    expect(getLegalMoves(state, { row: 8, col: 0 })).toHaveLength(0);
    expect(getLegalMoves(state, { row: 8, col: 1 })).toHaveLength(0);
    const bombMove = applyMove(state, { row: 8, col: 0 }, { row: 7, col: 0 });
    expect(bombMove.ok).toBe(false);
    if (!bombMove.ok) expect(bombMove.error.code).toBe("immobile_piece");
  });

  it("normal pieces move one orthogonal step", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 4 }, owner: Player.Red, rank: Rank.Captain },
        { coord: { row: 1, col: 4 }, owner: Player.Blue, rank: Rank.Captain },
      ],
      Player.Red,
    );
    const moves = getLegalMoves(state, { row: 8, col: 4 });
    expect(moves).toHaveLength(4);
    const next = move(state, { row: 8, col: 4 }, { row: 7, col: 4 });
    expect(pieceAt(next, { row: 7, col: 4 })?.rank).toBe(Rank.Captain);
    expect(next.phase).toBe("playing");
    expect(next.turn).toBe(Player.Blue);
  });

  it("cannot move diagonally or onto own pieces", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 4 }, owner: Player.Red, rank: Rank.Major },
        { coord: { row: 7, col: 4 }, owner: Player.Red, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const diag = applyMove(state, { row: 8, col: 4 }, { row: 7, col: 5 });
    expect(diag.ok).toBe(false);

    const own = applyMove(state, { row: 8, col: 4 }, { row: 7, col: 4 });
    expect(own.ok).toBe(false);
    if (!own.ok) expect(own.error.code).toBe("occupied");
  });

  it("cannot enter lakes", () => {
    const state = playingBoard(
      [{ coord: { row: 3, col: 2 }, owner: Player.Blue, rank: Rank.Lieutenant }],
      Player.Blue,
    );
    const intoLake = applyMove(state, { row: 3, col: 2 }, { row: 4, col: 2 });
    expect(intoLake.ok).toBe(false);
    if (!intoLake.ok) expect(intoLake.error.code).toBe("lake_square");
  });

  it("rejects moving opponent pieces or moving out of turn", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 1, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const opp = applyMove(state, { row: 1, col: 0 }, { row: 2, col: 0 });
    expect(opp.ok).toBe(false);
    if (!opp.ok) expect(opp.error.code).toBe("not_your_piece");
  });
});
