import {
  Player,
  getAllLegalMoves,
  getPieceAt,
  resolveCombat,
  type Coord,
  type GameState,
  type Player as PlayerId,
} from "@stratego/engine";
import { MATERIAL } from "./material.js";
import { chooseRandomMove } from "./randomAi.js";
import type { ChosenMove, MoveAi } from "./types.js";

export type ScoredMove = ChosenMove & { score: number };

export type ScoreOptions = {
  /** Add tiny noise so equal lines are not scripted. Default true. */
  readonly jitter?: boolean;
};

/** Forward direction on the board: Red marches toward row 0, Blue toward row 9. */
function forwardDelta(player: PlayerId): number {
  return player === Player.Red ? -1 : 1;
}

/**
 * Score a single candidate. Omniscient for v1 (sees ranks) so capture preference
 * is purposeful; fog remains a UI concern for the human.
 */
export function scoreMove(
  state: GameState,
  player: PlayerId,
  from: Coord,
  to: Coord,
  options: ScoreOptions = {},
): number {
  const jitter = options.jitter !== false;
  const mover = getPieceAt(state, from);
  if (!mover || mover.owner !== player) return Number.NEGATIVE_INFINITY;

  const target = getPieceAt(state, to);
  let score = 0;

  if (target) {
    const outcome = resolveCombat(mover, target);
    switch (outcome.kind) {
      case "flag_captured":
        return 1_000_000;
      case "attacker_wins":
        score += 2_000 + MATERIAL[target.rank] * 40 - MATERIAL[mover.rank] * 4;
        break;
      case "both_die":
        // Equal-rank trades are discouraged vs quiet progress (always negative vs forward steps).
        score += MATERIAL[target.rank] * 8 - MATERIAL[mover.rank] * 20;
        break;
      case "defender_wins":
        // Avoid known suicides (bombs, stronger defenders).
        score -= 5_000 + MATERIAL[mover.rank] * 30;
        break;
    }
  } else {
    const forward = forwardDelta(player);
    const rowGain = (to.row - from.row) * forward;
    score += rowGain * 12;
    // Slight preference to stay central rather than hug the edge.
    const centerPull = 4.5 - Math.abs(to.col - 4.5);
    score += centerPull * 1.5;
    // Nudge stronger pieces forward a bit more than scouts camping.
    score += MATERIAL[mover.rank] * Math.max(0, rowGain) * 0.4;
  }

  if (jitter) score += Math.random() * 0.01;
  return score;
}

export function scoreAllMoves(
  state: GameState,
  player: PlayerId,
  options: ScoreOptions = {},
): ScoredMove[] {
  const groups = getAllLegalMoves(state, player);
  const scored: ScoredMove[] = [];
  for (const group of groups) {
    for (const move of group.moves) {
      scored.push({
        from: group.from,
        to: move.to,
        score: scoreMove(state, player, group.from, move.to, options),
      });
    }
  }
  return scored;
}

/** Best legal move by heuristic score; falls back to random if none scored. */
export function chooseHeuristicMove(state: GameState, player: PlayerId): ChosenMove | null {
  const scored = scoreAllMoves(state, player);
  if (scored.length === 0) return null;

  let best = scored[0];
  if (!best) return chooseRandomMove(state, player);

  for (let i = 1; i < scored.length; i += 1) {
    const candidate = scored[i];
    if (!candidate) continue;
    if (candidate.score > best.score) best = candidate;
  }

  // Among near-ties (±0.5), pick uniformly for variety.
  const near = scored.filter((m) => m.score >= best.score - 0.5);
  if (near.length <= 1) return { from: best.from, to: best.to };
  const pick = near[Math.floor(Math.random() * near.length)];
  return pick ? { from: pick.from, to: pick.to } : { from: best.from, to: best.to };
}

export const heuristicMoveAi: MoveAi = {
  name: "heuristic",
  chooseMove: chooseHeuristicMove,
};
