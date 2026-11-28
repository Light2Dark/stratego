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

  it("rejects garbage, missing version, and incomplete boards", () => {
    expect(deserializeGame("{}").ok).toBe(false);
    expect(
      deserializeGame(JSON.stringify({ board: [], phase: "playing", turn: "red" })).ok,
    ).toBe(false);
    expect(deserializeGame("not-json").ok).toBe(false);

    const sample = playingBoard([
      { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
      { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Scout },
    ]);
    const base = {
      board: sample.board,
      phase: "playing",
      turn: "red",
      setupConfirmed: { red: true, blue: true },
      result: null,
      lastMove: null,
      nextPieceId: 2,
    };
    expect(deserializeGame(JSON.stringify(base)).ok).toBe(false); // missing version
    expect(deserializeGame(JSON.stringify({ ...base, version: 999 })).ok).toBe(false);
  });

  it("rejects duplicate piece ids", () => {
    const sample = playingBoard([
      { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout, id: "a" },
      { coord: { row: 0, col: 0 }, owner: Player.Blue, rank: Rank.Scout, id: "b" },
    ]);
    const board = sample.board.map((row, r) =>
      row.map((cell, c) => {
        if (r === 0 && c === 0 && cell.kind === "piece") {
          return { kind: "piece" as const, piece: { ...cell.piece, id: "a" } };
        }
        return cell;
      }),
    );
    expect(
      deserializeGame(
        JSON.stringify({ version: STATE_VERSION, ...sample, board }),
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
