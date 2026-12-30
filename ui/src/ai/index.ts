import { heuristicMoveAi } from "./heuristicAi.js";
import { chooseRandomMove, randomMoveAi } from "./randomAi.js";
import {
  heuristicSetupAi,
  placeHeuristicArmy,
  placeShuffledArmy,
  shuffledSetupAi,
} from "./setupAi.js";
import type { ChosenMove, MoveAi, SetupAi } from "./types.js";

/** Default solo opponent — purposeful heuristics with random as named fallback. */
export const defaultMoveAi = heuristicMoveAi satisfies MoveAi;
export const defaultSetupAi = heuristicSetupAi satisfies SetupAi;

export {
  chooseRandomMove,
  heuristicMoveAi,
  heuristicSetupAi,
  placeHeuristicArmy,
  placeShuffledArmy,
  randomMoveAi,
  shuffledSetupAi,
};
export type { ChosenMove, MoveAi, SetupAi };
