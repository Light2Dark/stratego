import { describe, expect, it } from "vitest";
import {
  Player,
  Rank,
  STATE_VERSION,
  deserializeGame,
  serializeGame,
} from "../src/index.js";
import { move, must, playingBoard, startClassicGame } from "./helpers.js";
import { getAllLegalMoves } from "../src/index.js";

describe("serialize / deserialize", () => {
  it("round-trips full GameState including version", () => {
    const state = startClassicGame();
    const first = getAllLegalMoves(state)[0];
    const firstMove = first?.moves[0];
    expect(first && firstMove).toBeTruthy();
    if (!first || !firstMove) return;
    const after = move(state, first.from, firstMove.to);
    const raw = JSON.parse(serializeGame(after)) as { version: number };
    expect(raw.version).toBe(STATE_VERSION);
    const restored = must(deserializeGame(serializeGame(after)));
    expect(restored).toEqual(after);
  });

  it("rejects garbage and incomplete boards", () => {
    expect(deserializeGame("{}").ok).toBe(false);
    expect(
      deserializeGame(JSON.stringify({ board: [], phase: "playing", turn: "red" })).ok,
    ).toBe(false);
    expect(deserializeGame("not-json").ok).toBe(false);
    expect(
      deserializeGame(
        JSON.stringify({
          version: 999,
          board: playingBoard([{ coord: { row: 0, col: 0 }, owner: Player.Red, rank: Rank.Scout }])
            .board,
          phase: "playing",
          turn: "red",
          setupConfirmed: { red: true, blue: true },
          result: null,
          lastMove: null,
          nextPieceId: 2,
        }),
      ).ok,
    ).toBe(false);
  });

  it("rejects lake/cell mismatches", () => {
    const good = playingBoard([
      { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
      { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
    ]);
    const board = good.board.map((row, r) =>
      row.map((cell, c) => (r === 4 && c === 2 ? { kind: "empty" as const } : cell)),
    );
    const bad = {
      version: STATE_VERSION,
      ...good,
      board,
    };
    expect(deserializeGame(JSON.stringify(bad)).ok).toBe(false);
  });
});
