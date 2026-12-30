import { describe, expect, it } from "vite-plus/test";
import {
  applyMove,
  autoPlaceClassicArmy,
  classicArmyRanks,
  confirmSetup,
  createGame,
  getAllLegalMoves,
  hasLegalMoves,
  placeArmy,
  allSetupSquares,
  isLake,
  Player,
  Rank,
} from "../src/index.js";
import { must, playingBoard } from "./helpers.js";

describe("no legal moves (trapped)", () => {
  it("finishes when a fully deployed starting player has no opening move", () => {
    const ranks = classicArmyRanks().filter((rank) => rank !== Rank.Bomb);
    const placements = allSetupSquares(Player.Red).map((coord) => {
      const coversExit = coord.row === 6 && !isLake({ row: 5, col: coord.col });
      const rank = coversExit ? Rank.Bomb : ranks.shift();
      if (!rank) throw new Error("Missing rank for setup square");
      return { coord, rank };
    });
    const redPlaced = must(placeArmy(createGame(), Player.Red, placements));
    const bothPlaced = must(autoPlaceClassicArmy(redPlaced, Player.Blue));
    const redReady = must(confirmSetup(bothPlaced, Player.Red));
    expect(redReady.phase).toBe("setup");
    const finished = must(confirmSetup(redReady, Player.Blue));
    expect(finished.phase).toBe("finished");
    expect(finished.lastMove).toBeNull();
    expect(finished.result).toEqual({ winner: Player.Blue, reason: "no_legal_moves" });
  });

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
