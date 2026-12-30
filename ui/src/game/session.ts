import {
  ALL_RANKS,
  CLASSIC_ARMY,
  Player,
  allSetupSquares,
  applyMove,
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
import {
  defaultMoveAi,
  defaultSetupAi,
  placeShuffledArmy,
  type MoveAi,
  type SetupAi,
} from "../ai/index.js";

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

function placeAiArmy(
  state: GameState,
  player: PlayerId,
  setupAi: SetupAi = defaultSetupAi,
): GameState | null {
  return setupAi.placeArmy(state, player) ?? placeShuffledArmy(state, player);
}

export function beginMatch(session: Session, setupAi: SetupAi = defaultSetupAi): Session | null {
  if (!humanSetupReady(session)) return null;
  const ai = opponentOf(session.human);
  let state = session.state;
  const placed = placeAiArmy(state, ai, setupAi);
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
export function applyAiTurn(session: Session, moveAi: MoveAi = defaultMoveAi): Session {
  if (session.mode !== "playing") return session;
  const ai = opponentOf(session.human);
  if (session.state.turn !== ai) return session;
  const choice = moveAi.chooseMove(session.state, ai);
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
