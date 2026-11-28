import type { Coord, GameState, Player } from "@stratego/engine";

export type ChosenMove = { from: Coord; to: Coord };

/** Swappable move picker — always returns a legal move or null. */
export type MoveAi = {
  readonly name: string;
  chooseMove(state: GameState, player: Player): ChosenMove | null;
};

/** Swappable setup placer — fills a legal classic army or null. */
export type SetupAi = {
  readonly name: string;
  placeArmy(state: GameState, player: Player): GameState | null;
};
