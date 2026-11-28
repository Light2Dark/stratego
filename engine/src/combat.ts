import { COMBAT_STRENGTH } from "./pieces.js";
import { Rank, type CombatOutcome, type Piece } from "./types.js";

/**
 * Resolve classic Stratego combat.
 *
 * Locked rules:
 * - Spy beats Marshal only when Spy is the attacker.
 * - Only Miner defeats Bomb; any other attacker dies on a bomb.
 * - Attacking the Flag captures it (attacker wins / flag_captured).
 * - Equal ranks both die.
 * - Otherwise higher combat strength wins.
 */
export function resolveCombat(attacker: Piece, defender: Piece): CombatOutcome {
  // Flag capture
  if (defender.rank === Rank.Flag) {
    return { kind: "flag_captured", attacker, defender };
  }

  // Bomb: only Miner defuses
  if (defender.rank === Rank.Bomb) {
    if (attacker.rank === Rank.Miner) {
      return { kind: "attacker_wins", attacker, defender };
    }
    return { kind: "defender_wins", attacker, defender };
  }

  // Spy vs Marshal: Spy wins only when Spy attacks
  if (attacker.rank === Rank.Spy && defender.rank === Rank.Marshal) {
    return { kind: "attacker_wins", attacker, defender };
  }
  if (attacker.rank === Rank.Marshal && defender.rank === Rank.Spy) {
    return { kind: "attacker_wins", attacker, defender };
  }

  const a = COMBAT_STRENGTH[attacker.rank];
  const d = COMBAT_STRENGTH[defender.rank];

  if (a === d) {
    return { kind: "both_die", attacker, defender };
  }
  if (a > d) {
    return { kind: "attacker_wins", attacker, defender };
  }
  return { kind: "defender_wins", attacker, defender };
}
