import {
  ALL_RANKS,
  Player,
  Rank,
  allSetupSquares,
  getPieceAt,
  placeArmy,
  type Coord,
  type Player as Army,
} from "@stratego/engine";
import { canPlaceAt, humanSetupReady, startSession, type Session } from "./session.js";

// Rows run from the front line to the rear, independent of the chosen army.
const symbols: Readonly<Record<string, Rank>> = {
  A: Rank.Marshal,
  9: Rank.General,
  8: Rank.Colonel,
  7: Rank.Major,
  6: Rank.Captain,
  5: Rank.Lieutenant,
  4: Rank.Sergeant,
  3: Rank.Miner,
  2: Rank.Scout,
  1: Rank.Spy,
  B: Rank.Bomb,
  F: Rank.Flag,
};
export const formations = {
  Balanced: ["2745262282", "839A461753", "27235B6462", "3B4B5BFB3B"],
  Aggressive: ["2A62897262", "5438125342", "BB26524737", "BFB34B5B63"],
  Defensive: ["2453226522", "3867914235", "7B524827A6", "BFB4B3B6B3"],
};

function squares(player: Army) {
  const coords = allSetupSquares(player);
  if (player === Player.Blue) coords.sort((a, b) => b.row - a.row);
  return coords;
}

export function readFormation(session: Session) {
  return squares(session.human).map((coord) => getPieceAt(session.state, coord)?.rank);
}

export function loadFormation(player: Army, ranks: unknown): Session | null {
  const coords = squares(player);
  if (!Array.isArray(ranks) || ranks.length !== coords.length) return null;
  const placements: { coord: Coord; rank: Rank }[] = [];
  for (const [i, coord] of coords.entries()) {
    const rank = ALL_RANKS.find((candidate) => candidate === ranks[i]);
    if (!rank) return null;
    placements.push({ coord, rank });
  }
  const fresh = startSession(player);
  const result = placeArmy(fresh.state, player, placements);
  if (!result.ok) return null;
  const next = { ...fresh, state: result.value };
  return humanSetupReady(next) ? next : null;
}

export function preset(player: Army, name: keyof typeof formations) {
  return loadFormation(
    player,
    Array.from(formations[name].join(""), (key) => symbols[key]),
  );
}

export function rearrange(session: Session, from: Coord, to: Coord): Session | null {
  if (session.mode !== "setup" || !canPlaceAt(session, from) || !canPlaceAt(session, to))
    return null;
  const board = session.state.board.map((row) => row.slice());
  const origin = board[from.row];
  const target = board[to.row];
  const source = origin?.[from.col];
  const destination = target?.[to.col];
  if (!origin || !target || source?.kind !== "piece" || !destination) return null;
  // Keep piece IDs stable so private notes follow a counter through a swap.
  origin[from.col] = destination;
  target[to.col] = source;
  return { ...session, state: { ...session.state, board } };
}
