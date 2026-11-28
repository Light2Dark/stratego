import { combatStrength } from "./pieces.js";
import { Rank, type CombatOutcome, type Piece } from "./types.js";

export function resolveCombat(attacker: Piece, defender: Piece): CombatOutcome {
  if (defender.rank === Rank.Flag) {
    return { kind: "flag_captured", attacker, defender };
  }

  if (defender.rank === Rank.Bomb) {
    return attacker.rank === Rank.Miner
      ? { kind: "attacker_wins", attacker, defender }
      : { kind: "defender_wins", attacker, defender };
  }

  if (attacker.rank === Rank.Spy && defender.rank === Rank.Marshal) {
    return { kind: "attacker_wins", attacker, defender };
  }

  const a = combatStrength(attacker.rank);
  const d = combatStrength(defender.rank);
  if (a === d) return { kind: "both_die", attacker, defender };
  if (a > d) return { kind: "attacker_wins", attacker, defender };
  return { kind: "defender_wins", attacker, defender };
}
