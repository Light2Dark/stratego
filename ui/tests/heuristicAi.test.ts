import {
  Player,
  Rank,
  createGame,
  getLegalMoves,
  isSetupComplete,
  opponentOf,
} from "@stratego/engine";
import { describe, expect, it } from "vitest";
import { chooseHeuristicMove, scoreAllMoves, scoreMove } from "../src/ai/heuristicAi.js";
import { placeHeuristicArmy } from "../src/ai/setupAi.js";
import { playingBoard } from "./helpers.js";

describe("heuristic move scoring", () => {
  it("prefers capturing the flag over any other move", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 5, col: 1 }, owner: Player.Red, rank: Rank.Marshal },
        { coord: { row: 4, col: 1 }, owner: Player.Blue, rank: Rank.Spy },
      ],
      Player.Red,
    );

    const choice = chooseHeuristicMove(state, Player.Red);
    expect(choice).toEqual({ from: { row: 5, col: 0 }, to: { row: 4, col: 0 } });
  });

  it("prefers capturing a high-value piece over a low-value one", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Marshal },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.General },
        { coord: { row: 5, col: 1 }, owner: Player.Red, rank: Rank.Marshal, id: "m2" },
        { coord: { row: 4, col: 1 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );

    const scored = scoreAllMoves(state, Player.Red, { jitter: false });
    const generalHit = scored.find(
      (m) => m.from.col === 0 && m.to.row === 4 && m.to.col === 0,
    );
    const scoutHit = scored.find(
      (m) => m.from.col === 1 && m.to.row === 4 && m.to.col === 1,
    );
    expect(generalHit && scoutHit).toBeTruthy();
    if (!generalHit || !scoutHit) return;
    expect(generalHit.score).toBeGreaterThan(scoutHit.score);

    const choice = chooseHeuristicMove(state, Player.Red);
    expect(choice).toEqual({ from: { row: 5, col: 0 }, to: { row: 4, col: 0 } });
  });

  it("avoids attacking a bomb with a non-miner", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Captain },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 5, col: 1 }, owner: Player.Red, rank: Rank.Captain, id: "c2" },
      ],
      Player.Red,
    );

    const attackBomb = scoreMove(
      state,
      Player.Red,
      { row: 5, col: 0 },
      { row: 4, col: 0 },
      { jitter: false },
    );
    const stepAside = scoreMove(
      state,
      Player.Red,
      { row: 5, col: 1 },
      { row: 4, col: 1 },
      { jitter: false },
    );
    expect(attackBomb).toBeLessThan(stepAside);
  });

  it("prefers miner defusing a bomb over a quiet step", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Miner },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 5, col: 1 }, owner: Player.Red, rank: Rank.Miner, id: "n2" },
      ],
      Player.Red,
    );

    const defuse = scoreMove(
      state,
      Player.Red,
      { row: 5, col: 0 },
      { row: 4, col: 0 },
      { jitter: false },
    );
    const quiet = scoreMove(
      state,
      Player.Red,
      { row: 5, col: 1 },
      { row: 4, col: 1 },
      { jitter: false },
    );
    expect(defuse).toBeGreaterThan(quiet);
  });

  it("Spy attacking Marshal scores as a winning capture", () => {
    const state = playingBoard(
      [
        { coord: { row: 5, col: 0 }, owner: Player.Red, rank: Rank.Spy },
        { coord: { row: 4, col: 0 }, owner: Player.Blue, rank: Rank.Marshal },
        { coord: { row: 5, col: 1 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 4, col: 1 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );

    const spyHit = scoreMove(
      state,
      Player.Red,
      { row: 5, col: 0 },
      { row: 4, col: 0 },
      { jitter: false },
    );
    const scoutHit = scoreMove(
      state,
      Player.Red,
      { row: 5, col: 1 },
      { row: 4, col: 1 },
      { jitter: false },
    );
    expect(spyHit).toBeGreaterThan(scoutHit);
  });

  it("always returns a legal move when any exist", () => {
    const state = playingBoard(
      [
        { coord: { row: 8, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );
    const choice = chooseHeuristicMove(state, Player.Red);
    expect(choice).not.toBeNull();
    if (!choice) return;
    expect(choice.from).toEqual({ row: 8, col: 0 });
    const legal = getLegalMoves(state, choice.from);
    expect(legal.some((m) => m.to.row === choice.to.row && m.to.col === choice.to.col)).toBe(
      true,
    );
  });

  it("returns null when the player has no legal moves", () => {
    const state = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Bomb },
        { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
      ],
      Player.Red,
    );
    expect(chooseHeuristicMove(state, Player.Red)).toBeNull();
  });
});

describe("heuristic setup", () => {
  it("places a complete legal classic army with flag on the back row", () => {
    for (const human of [Player.Red, Player.Blue] as const) {
      const ai = opponentOf(human);
      const state = createGame({ startingPlayer: Player.Red });
      const placed = placeHeuristicArmy(state, ai);
      expect(placed).not.toBeNull();
      if (!placed) return;
      expect(isSetupComplete(placed.board, ai)).toBe(true);

      const back = ai === Player.Blue ? 0 : 9;
      let flagOnBack = false;
      for (let col = 0; col < 10; col += 1) {
        const cell = placed.board[back]?.[col];
        if (cell?.kind === "piece" && cell.piece.owner === ai && cell.piece.rank === Rank.Flag) {
          flagOnBack = true;
        }
      }
      expect(flagOnBack).toBe(true);
    }
  });
});
