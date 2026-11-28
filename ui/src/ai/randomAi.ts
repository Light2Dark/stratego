import { getAllLegalMoves, type Coord, type GameState, type Player } from "@stratego/engine";

export type ChosenMove = { from: Coord; to: Coord };

/** Pick a uniformly random legal move for `player`, or null if none. */
export function chooseRandomMove(state: GameState, player: Player): ChosenMove | null {
  const groups = getAllLegalMoves(state, player);
  const flat: ChosenMove[] = [];
  for (const group of groups) {
    for (const move of group.moves) {
      flat.push({ from: group.from, to: move.to });
    }
  }
  if (flat.length === 0) return null;
  const pick = flat[Math.floor(Math.random() * flat.length)];
  return pick ?? null;
}
