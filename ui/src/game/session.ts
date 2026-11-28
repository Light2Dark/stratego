import {
  ALL_RANKS,
  CLASSIC_ARMY,
  Player,
  allSetupSquares,
  applyMove,
  classicArmyRanks,
  clearPlacement,
  confirmSetup,
  countRanksOnBoard,
  createGame,
  getCell,
  getLegalMoves,
  hasLegalMoves,
  isInSetupZone,
  isSetupComplete,
  opponentOf,
  placePiece,
  type Coord,
  type GameState,
  type Player as PlayerId,
  type Rank,
} from "@stratego/engine";
import { chooseRandomMove } from "../ai/randomAi.js";

export type SessionMode = "pick_side" | "setup" | "playing" | "finished";

export type Session = {
  readonly human: PlayerId;
  readonly state: GameState;
  readonly mode: SessionMode;
};

export function startSession(human: PlayerId): Session {
  return {
    human,
    state: createGame({ startingPlayer: Player.Red }),
    mode: "setup",
  };
}

export function placeHumanPiece(session: Session, coord: Coord, rank: Rank): Session | null {
  const result = placePiece(session.state, session.human, coord, rank);
  if (!result.ok) return null;
  return { ...session, state: result.value };
}

export function clearHumanPiece(session: Session, coord: Coord): Session | null {
  const result = clearPlacement(session.state, session.human, coord);
  if (!result.ok) return null;
  return { ...session, state: result.value };
}

/** Fills only unplaced quota ranks onto empty setup squares. */
export function autoFillHuman(session: Session): Session | null {
  const remaining = remainingRanks(session);
  const ranks: Rank[] = [];
  for (const rank of ALL_RANKS) {
    for (let i = 0; i < remaining[rank]; i += 1) ranks.push(rank);
  }
  if (ranks.length === 0) return session;

  const coords = allSetupSquares(session.human).filter(
    (c) => getCell(session.state.board, c)?.kind === "empty",
  );
  if (coords.length < ranks.length) return null;

  let state = session.state;
  for (let i = 0; i < ranks.length; i += 1) {
    const coord = coords[i];
    const rank = ranks[i];
    if (!coord || !rank) return null;
    const result = placePiece(state, session.human, coord, rank);
    if (!result.ok) return null;
    state = result.value;
  }
  return { ...session, state };
}

export function humanSetupReady(session: Session): boolean {
  return isSetupComplete(session.state.board, session.human);
}

export function remainingRanks(session: Session): Record<Rank, number> {
  const counts = countRanksOnBoard(session.state.board, session.human);
  const out = { ...counts };
  for (const rank of ALL_RANKS) {
    out[rank] = CLASSIC_ARMY[rank] - counts[rank];
  }
  return out;
}

function shuffleInPlace(items: unknown[]): void {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = items[i];
    const b = items[j];
    if (a === undefined || b === undefined) continue;
    items[i] = b;
    items[j] = a;
  }
}

/** Random classic army for AI — ranks and squares are shuffled. */
function autoPlaceShuffledArmy(state: GameState, player: PlayerId): GameState | null {
  const ranks = classicArmyRanks();
  shuffleInPlace(ranks);
  const coords = allSetupSquares(player).filter(
    (c) => getCell(state.board, c)?.kind === "empty",
  );
  shuffleInPlace(coords);
  if (coords.length < ranks.length) return null;

  let next = state;
  for (let i = 0; i < ranks.length; i += 1) {
    const coord = coords[i];
    const rank = ranks[i];
    if (!coord || !rank) return null;
    const result = placePiece(next, player, coord, rank);
    if (!result.ok) return null;
    next = result.value;
  }
  return next;
}

export function beginMatch(session: Session): Session | null {
  if (!humanSetupReady(session)) return null;
  const ai = opponentOf(session.human);
  let state = session.state;
  const placed = autoPlaceShuffledArmy(state, ai);
  if (!placed) return null;
  state = placed;

  const humanConfirm = confirmSetup(state, session.human);
  if (!humanConfirm.ok) return null;
  state = humanConfirm.value;

  const aiConfirm = confirmSetup(state, ai);
  if (!aiConfirm.ok) return null;
  state = aiConfirm.value;

  if (state.phase === "playing" && !hasLegalMoves(state, state.turn)) {
    state = {
      ...state,
      phase: "finished",
      result: { winner: opponentOf(state.turn), reason: "no_legal_moves" },
    };
  }

  return {
    ...session,
    state,
    mode: state.phase === "finished" ? "finished" : "playing",
  };
}

/** Human move only — AI is applied separately via `applyAiTurn`. */
export function playHumanMove(session: Session, from: Coord, to: Coord): Session | null {
  if (session.mode !== "playing") return null;
  if (session.state.turn !== session.human) return null;
  const result = applyMove(session.state, from, to);
  if (!result.ok) return null;
  return {
    ...session,
    state: result.value,
    mode: result.value.phase === "finished" ? "finished" : "playing",
  };
}

/** Returns the same session reference when no AI move is applied. */
export function applyAiTurn(session: Session): Session {
  if (session.mode !== "playing") return session;
  const ai = opponentOf(session.human);
  if (session.state.turn !== ai) return session;
  const choice = chooseRandomMove(session.state, ai);
  if (!choice) return session;
  const result = applyMove(session.state, choice.from, choice.to);
  if (!result.ok) return session;
  return {
    ...session,
    state: result.value,
    mode: result.value.phase === "finished" ? "finished" : "playing",
  };
}

export function legalTargets(session: Session, from: Coord): Coord[] {
  return getLegalMoves(session.state, from).map((m) => m.to);
}

export function canPlaceAt(session: Session, coord: Coord): boolean {
  return isInSetupZone(session.human, coord);
}

export { opponentOf, Player };
