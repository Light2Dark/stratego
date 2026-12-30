import { getPieceAt, Player, Rank } from "@stratego/engine";
import { describe, expect, it } from "vite-plus/test";
import { loadFormation, preset, readFormation, rearrange } from "../src/game/formations.js";

describe("formation editor", () => {
  it.each(["Balanced", "Aggressive", "Defensive"] as const)(
    "loads %s with the front line facing the opponent on either side",
    (name) => {
      const red = preset(Player.Red, name);
      const blue = preset(Player.Blue, name);
      if (!red || !blue) throw new Error("Preset violates army quotas");
      const restored = loadFormation(Player.Blue, readFormation(red));
      expect(restored?.state.board).toEqual(blue.state.board);
      expect(
        blue.state.board[0]?.some((cell) => cell.kind === "piece" && cell.piece.rank === Rank.Flag),
      ).toBe(true);
    },
  );

  it("rejects malformed saves and invalid quotas", () => {
    expect(loadFormation(Player.Red, Array(40).fill("unknown"))).toBeNull();
    expect(loadFormation(Player.Red, Array(40).fill(Rank.Scout))).toBeNull();
  });

  it("swaps piece identities and rejects moves outside the deployment zone", () => {
    const session = preset(Player.Red, "Balanced");
    if (!session) throw new Error("Invalid preset");
    const a = { row: 6, col: 0 };
    const b = { row: 6, col: 1 };
    const first = getPieceAt(session.state, a);
    const second = getPieceAt(session.state, b);
    const next = rearrange(session, a, b);
    if (!next) throw new Error("Swap failed");
    expect(getPieceAt(next.state, a)).toBe(second);
    expect(getPieceAt(next.state, b)).toBe(first);
    expect(getPieceAt(session.state, a)).toBe(first);
    expect(rearrange(session, a, { row: 5, col: 0 })).toBeNull();
  });
});
