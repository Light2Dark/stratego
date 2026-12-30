import { describe, expect, it } from "vite-plus/test";
import { applyMove, getLegalMoves, Player, Rank } from "../src/index.js";
import { move, pieceAt, playingBoard } from "./helpers.js";

describe("scout movement and attack-after-long-move", () => {
  it("may slide any number of empty orthogonal squares", () => {
    const state = playingBoard(
      [{ coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout }],
      Player.Red,
    );
    const moves = getLegalMoves(state, { row: 9, col: 0 });
    // Up the file until lake/edge — col 0 has no lakes, so rows 8..0
    const ups = moves.filter((m) => m.to.col === 0 && m.to.row < 9);
    expect(ups.map((m) => m.to.row).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("may attack an enemy at the end of a long move (locked rule)", () => {
    const state = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 5 }, owner: Player.Blue, rank: Rank.Spy },
      ],
      Player.Red,
    );
    const moves = getLegalMoves(state, { row: 9, col: 0 });
    const attack = moves.find((m) => m.to.row === 9 && m.to.col === 5);
    expect(attack).toEqual({ to: { row: 9, col: 5 }, isAttack: true });

    const next = move(state, { row: 9, col: 0 }, { row: 9, col: 5 });
    expect(pieceAt(next, { row: 9, col: 5 })?.rank).toBe(Rank.Scout);
    expect(pieceAt(next, { row: 9, col: 0 })).toBeNull();
    expect(next.lastMove?.combat?.kind).toBe("attacker_wins");
  });

  it("cannot jump over pieces or lakes", () => {
    const blocked = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 2 }, owner: Player.Red, rank: Rank.Miner },
        { coord: { row: 9, col: 4 }, owner: Player.Blue, rank: Rank.Spy },
      ],
      Player.Red,
    );
    const moves = getLegalMoves(blocked, { row: 9, col: 0 });
    expect(moves.some((m) => m.to.col === 4)).toBe(false);
    expect(moves.some((m) => m.to.col === 2)).toBe(false);
    expect(moves.some((m) => m.to.col === 1)).toBe(true);

    // Path across lake from (3,2) upward into lake row 4 col 2 — lake blocks entry
    const nearLake = playingBoard(
      [{ coord: { row: 3, col: 2 }, owner: Player.Red, rank: Rank.Scout }],
      Player.Red,
    );
    const lakeMoves = getLegalMoves(nearLake, { row: 3, col: 2 });
    expect(lakeMoves.some((m) => m.to.row === 4 && m.to.col === 2)).toBe(false);
    expect(lakeMoves.some((m) => m.to.row === 5 && m.to.col === 2)).toBe(false);
  });

  it("rejects blocked long-path attack via applyMove", () => {
    const state = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 2 }, owner: Player.Blue, rank: Rank.Miner },
        { coord: { row: 9, col: 4 }, owner: Player.Blue, rank: Rank.Spy },
      ],
      Player.Red,
    );
    const result = applyMove(state, { row: 9, col: 0 }, { row: 9, col: 4 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("blocked_path");
  });

  it("non-scout cannot make a long move", () => {
    const state = playingBoard(
      [{ coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Marshal }],
      Player.Red,
    );
    const result = applyMove(state, { row: 9, col: 0 }, { row: 9, col: 2 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("illegal_path");
    expect(getLegalMoves(state, { row: 9, col: 0 })).toHaveLength(2); // up + right only one step each open
  });

  it("long-move onto Bomb dies; onto Flag captures; onto Marshal loses", () => {
    const vsBomb = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 4 }, owner: Player.Blue, rank: Rank.Bomb },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 8, col: 9 }, owner: Player.Red, rank: Rank.Miner },
      ],
      Player.Red,
    );
    const afterBomb = move(vsBomb, { row: 9, col: 0 }, { row: 9, col: 4 });
    expect(pieceAt(afterBomb, { row: 9, col: 0 })).toBeNull();
    expect(pieceAt(afterBomb, { row: 9, col: 4 })?.rank).toBe(Rank.Bomb);
    expect(afterBomb.lastMove?.combat?.kind).toBe("defender_wins");

    const vsFlag = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 4 }, owner: Player.Blue, rank: Rank.Flag },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 8, col: 9 }, owner: Player.Red, rank: Rank.Miner },
      ],
      Player.Red,
    );
    const afterFlag = move(vsFlag, { row: 9, col: 0 }, { row: 9, col: 4 });
    expect(pieceAt(afterFlag, { row: 9, col: 0 })).toBeNull();
    expect(pieceAt(afterFlag, { row: 9, col: 4 })?.rank).toBe(Rank.Scout);
    expect(afterFlag.phase).toBe("finished");
    expect(afterFlag.result).toEqual({ winner: Player.Red, reason: "flag_captured" });

    const vsMarshal = playingBoard(
      [
        { coord: { row: 9, col: 0 }, owner: Player.Red, rank: Rank.Scout },
        { coord: { row: 9, col: 4 }, owner: Player.Blue, rank: Rank.Marshal },
        { coord: { row: 0, col: 9 }, owner: Player.Blue, rank: Rank.Scout },
        { coord: { row: 8, col: 9 }, owner: Player.Red, rank: Rank.Miner },
      ],
      Player.Red,
    );
    const afterMarshal = move(vsMarshal, { row: 9, col: 0 }, { row: 9, col: 4 });
    expect(pieceAt(afterMarshal, { row: 9, col: 0 })).toBeNull();
    expect(pieceAt(afterMarshal, { row: 9, col: 4 })?.rank).toBe(Rank.Marshal);
    expect(afterMarshal.lastMove?.combat?.kind).toBe("defender_wins");
  });
});
