import { describe, expect, it } from "vite-plus/test";
import { resolveCombat, createPiece, Player, Rank } from "../src/index.js";

const red = (rank: Rank, id = "r") => createPiece(id, Player.Red, rank);
const blue = (rank: Rank, id = "b") => createPiece(id, Player.Blue, rank);

describe("combat — locked classic rules", () => {
  it("Spy beats Marshal only when Spy attacks", () => {
    const spyAttacks = resolveCombat(red(Rank.Spy), blue(Rank.Marshal));
    expect(spyAttacks.kind).toBe("attacker_wins");

    const marshalAttacks = resolveCombat(red(Rank.Marshal), blue(Rank.Spy));
    expect(marshalAttacks.kind).toBe("attacker_wins");
    if (marshalAttacks.kind === "attacker_wins") {
      expect(marshalAttacks.attacker.rank).toBe(Rank.Marshal);
    }
  });

  it("only Miner defuses Bomb; other attackers die", () => {
    expect(resolveCombat(red(Rank.Miner), blue(Rank.Bomb)).kind).toBe("attacker_wins");
    expect(resolveCombat(red(Rank.Marshal), blue(Rank.Bomb)).kind).toBe("defender_wins");
    expect(resolveCombat(red(Rank.Scout), blue(Rank.Bomb)).kind).toBe("defender_wins");
    expect(resolveCombat(red(Rank.Spy), blue(Rank.Bomb)).kind).toBe("defender_wins");
    expect(resolveCombat(red(Rank.General), blue(Rank.Bomb)).kind).toBe("defender_wins");
  });

  it("attacking Flag yields flag_captured", () => {
    const outcome = resolveCombat(red(Rank.Scout), blue(Rank.Flag));
    expect(outcome.kind).toBe("flag_captured");
  });

  it("equal ranks both die", () => {
    expect(resolveCombat(red(Rank.Captain), blue(Rank.Captain)).kind).toBe("both_die");
    expect(resolveCombat(red(Rank.Marshal), blue(Rank.Marshal)).kind).toBe("both_die");
    expect(resolveCombat(red(Rank.Spy), blue(Rank.Spy)).kind).toBe("both_die");
  });

  it("higher rank wins in normal matchups", () => {
    expect(resolveCombat(red(Rank.Marshal), blue(Rank.General)).kind).toBe("attacker_wins");
    expect(resolveCombat(red(Rank.Scout), blue(Rank.Marshal)).kind).toBe("defender_wins");
    expect(resolveCombat(red(Rank.Miner), blue(Rank.Spy)).kind).toBe("attacker_wins");
    expect(resolveCombat(red(Rank.Spy), blue(Rank.Scout)).kind).toBe("defender_wins");
  });

  it("Spy loses to non-Marshal when attacking", () => {
    expect(resolveCombat(red(Rank.Spy), blue(Rank.General)).kind).toBe("defender_wins");
    expect(resolveCombat(red(Rank.Spy), blue(Rank.Miner)).kind).toBe("defender_wins");
  });
});
