import { describe, expect, it } from "vite-plus/test";
import {
  applyMove,
  deserializeGame,
  getAllLegalMoves,
  getLegalMoves,
  serializeGame,
  Player,
  Rank,
  type GameState,
} from "../src/index.js";
import { move, must, playingBoard } from "./helpers.js";

const blueStart = { row: 0, col: 9 };
const blueNext = { row: 1, col: 9 };
const start = { row: 9, col: 1 };
const next = { row: 9, col: 2 };

function shuttleRedThreeTimes(state: GameState): GameState {
  state = move(state, start, next);
  state = move(state, blueStart, blueNext);
  state = move(state, next, start);
  state = move(state, blueNext, blueStart);
  return move(state, start, next);
}

describe("two-square rule", () => {
  it("rejects the fourth traversal, preserves it on restore, and allows another square", () => {
    const state = playingBoard([
      { coord: start, owner: Player.Red, rank: Rank.Scout },
      { coord: blueStart, owner: Player.Blue, rank: Rank.Captain },
    ]);
    const redShuttled = shuttleRedThreeTimes(state);
    const offTurn = getAllLegalMoves(redShuttled, Player.Red).find(
      ({ from }) => from.row === next.row && from.col === next.col,
    );
    expect(offTurn?.moves).not.toContainEqual({ to: start, isAttack: false });
    const redTurn = move(redShuttled, blueStart, blueNext);
    const restored = must(deserializeGame(serializeGame(redTurn)));
    expect(getLegalMoves(restored, next)).not.toContainEqual({ to: start, isAttack: false });
    expect(applyMove(restored, next, start)).toMatchObject({
      ok: false,
      error: { code: "two_square_rule" },
    });
    const farther = { row: 9, col: 0 };
    expect(getLegalMoves(restored, next)).toContainEqual({ to: farther, isAttack: false });
    const changedSquares = move(restored, next, farther);
    const blueChangedSquares = move(changedSquares, blueNext, { row: 1, col: 8 });
    const backToNext = move(blueChangedSquares, farther, next);
    const returnToRed = move(backToNext, { row: 1, col: 8 }, blueNext);
    expect(applyMove(returnToRed, next, start).ok).toBe(true);
  });

  it("finishes when the only available square is forbidden by the rule", () => {
    const state = playingBoard([
      { coord: start, owner: Player.Red, rank: Rank.Captain },
      { coord: { row: 8, col: 2 }, owner: Player.Red, rank: Rank.Bomb },
      { coord: { row: 8, col: 1 }, owner: Player.Red, rank: Rank.Bomb },
      { coord: { row: 9, col: 3 }, owner: Player.Red, rank: Rank.Bomb },
      { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Bomb },
      { coord: blueStart, owner: Player.Blue, rank: Rank.Captain },
    ]);
    const finished = move(shuttleRedThreeTimes(state), blueStart, blueNext);
    expect(finished.phase).toBe("finished");
    expect(finished.result).toEqual({ winner: Player.Blue, reason: "no_legal_moves" });
  });
});
