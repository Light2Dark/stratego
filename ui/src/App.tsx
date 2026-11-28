import {
  coordsEqual,
  getPieceAt,
  type Coord,
  type Player as PlayerId,
  type Rank,
} from "@stratego/engine";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { playSfx } from "./audio/sfx.js";
import { BoardView } from "./components/BoardView.js";
import { SettingsBar } from "./components/SettingsBar.js";
import { SetupTray } from "./components/SetupTray.js";
import { SidePicker } from "./components/SidePicker.js";
import {
  Player,
  applyAiTurn,
  autoFillHuman,
  beginMatch,
  canPlaceAt,
  clearHumanPiece,
  humanSetupReady,
  legalTargets,
  placeHumanPiece,
  playHumanMove,
  remainingRanks,
  startSession,
  type Session,
} from "./game/session.js";
import type { LabelScheme } from "./ranks.js";

type UiPhase = "pick" | "play";

const AI_DELAY_MS = 380;

export function App() {
  const [phase, setPhase] = useState<UiPhase>("pick");
  const [session, setSession] = useState<Session | null>(null);
  const [selectedRank, setSelectedRank] = useState<Rank | null>(null);
  const [selected, setSelected] = useState<Coord | null>(null);
  const [scheme, setScheme] = useState<LabelScheme>("default");
  const [muted, setMutedState] = useState(false);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const [message, setMessage] = useState("");
  const aiEpoch = useRef(0);

  const resetToPicker = useCallback(() => {
    aiEpoch.current += 1;
    setPhase("pick");
    setSession(null);
    setSelected(null);
    setSelectedRank(null);
    setRevealed(new Set());
    setMessage("");
  }, []);

  useEffect(() => {
    if (!session || session.mode !== "playing") return;
    if (session.state.turn === session.human) return;

    const epoch = aiEpoch.current;
    const pending = session;
    const timer = window.setTimeout(() => {
      if (epoch !== aiEpoch.current) return;
      const next = applyAiTurn(pending);
      if (next === pending) return;
      setSession((prev) => {
        if (!prev || prev.mode !== "playing") return prev;
        if (prev.state.turn === prev.human) return prev;
        if (prev.state.lastMove !== pending.state.lastMove) return prev;
        return next;
      });
      rememberCombat(next, setRevealed);
      playSfx(next.state.lastMove?.combat ? "combat" : "move");
      if (next.mode === "finished" && next.state.result) {
        setMessage(
          next.state.result.winner === next.human
            ? `You win — ${reasonText(next.state.result.reason)}.`
            : `Defeat — ${reasonText(next.state.result.reason)}.`,
        );
      } else {
        setMessage("Make a move.");
      }
    }, AI_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [session]);

  const onPickSide = useCallback((side: PlayerId) => {
    playSfx("ui");
    setSession(startSession(side));
    setPhase("play");
    setSelectedRank(null);
    setSelected(null);
    setMessage("Place your army in the highlighted zone.");
  }, []);

  const remaining = useMemo(
    () => (session ? remainingRanks(session) : null),
    [session],
  );

  const legal = useMemo(() => {
    if (!session || !selected || session.mode !== "playing") return [];
    return legalTargets(session, selected);
  }, [session, selected]);

  useEffect(() => {
    if (!session || session.mode !== "finished" || !session.state.result) return;
    const won = session.state.result.winner === session.human;
    playSfx(won ? "win" : "lose");
  }, [session]);

  const onCell = useCallback(
    (coord: Coord) => {
      if (!session) return;

      if (session.mode === "setup") {
        const piece = getPieceAt(session.state, coord);
        if (piece && piece.owner === session.human) {
          const cleared = clearHumanPiece(session, coord);
          if (cleared) {
            playSfx("select");
            setSession(cleared);
            setSelectedRank(piece.rank);
            setMessage("Picked up — tap a square to place.");
          }
          return;
        }
        if (!selectedRank) {
          setMessage("Select a piece from the tray first.");
          return;
        }
        if (!canPlaceAt(session, coord)) {
          setMessage("Place only in your setup zone.");
          return;
        }
        const next = placeHumanPiece(session, coord, selectedRank);
        if (!next) {
          setMessage("Cannot place there.");
          return;
        }
        playSfx("place");
        const left = remainingRanks(next)[selectedRank];
        setSession(next);
        if (left <= 0) setSelectedRank(null);
        setMessage(humanSetupReady(next) ? "Army ready — start when you like." : "Piece placed.");
        return;
      }

      if (session.mode !== "playing") return;
      if (session.state.turn !== session.human) {
        setMessage("Waiting for opponent…");
        return;
      }

      const piece = getPieceAt(session.state, coord);

      if (selected) {
        if (coordsEqual(selected, coord)) {
          setSelected(null);
          playSfx("select");
          return;
        }
        const targets = legalTargets(session, selected);
        if (targets.some((t) => coordsEqual(t, coord))) {
          const next = playHumanMove(session, selected, coord);
          if (!next) {
            setMessage("Illegal move.");
            return;
          }
          playSfx(next.state.lastMove?.combat ? "combat" : "move");
          rememberCombat(next, setRevealed);
          setSession(next);
          setSelected(null);
          if (next.mode === "finished" && next.state.result) {
            setMessage(
              next.state.result.winner === next.human
                ? `You win — ${reasonText(next.state.result.reason)}.`
                : `Defeat — ${reasonText(next.state.result.reason)}.`,
            );
          } else {
            setMessage("Opponent is thinking…");
          }
          return;
        }
      }

      if (piece && piece.owner === session.human) {
        setSelected(coord);
        playSfx("select");
        const targets = legalTargets(session, coord);
        setMessage(
          targets.length > 0
            ? "Tap a highlighted square to move."
            : "That piece has no legal moves.",
        );
        return;
      }

      setSelected(null);
    },
    [session, selectedRank, selected],
  );

  if (phase === "pick" || !session) {
    return (
      <div className="app">
        <SidePicker onPick={onPickSide} />
        <SettingsBar
          scheme={scheme}
          onScheme={setScheme}
          muted={muted}
          onMuted={setMutedState}
        />
      </div>
    );
  }

  const ready = humanSetupReady(session);
  const turnLabel =
    session.mode === "setup"
      ? "Setup"
      : session.mode === "finished"
        ? "Game over"
        : session.state.turn === session.human
          ? "Your turn"
          : "Opponent turn";

  return (
    <div className="app">
      <h1 className="brand">Stratego</h1>
      <div className="panel">
        <div className="toolbar">
          <div className="status">
            Playing as <em>{session.human === Player.Red ? "Red" : "Blue"}</em>
            {" · "}
            {turnLabel}
            {message ? ` — ${message}` : ""}
          </div>
          <div className="actions">
            {session.mode === "setup" ? (
              <>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const next = autoFillHuman(session);
                    if (!next) {
                      setMessage("Could not auto-place.");
                      return;
                    }
                    playSfx("place");
                    setSession(next);
                    setSelectedRank(null);
                    setMessage("Auto-placed remaining pieces.");
                  }}
                >
                  Auto-place
                </button>
                <button
                  type="button"
                  className="btn primary"
                  disabled={!ready}
                  onClick={() => {
                    const next = beginMatch(session);
                    if (!next) {
                      setMessage("Finish placing your army first.");
                      return;
                    }
                    playSfx("ui");
                    setSession(next);
                    setSelected(null);
                    if (next.state.turn !== next.human) {
                      setMessage("Opponent moves first.");
                    } else {
                      setMessage("Make a move.");
                    }
                  }}
                >
                  Start game
                </button>
              </>
            ) : (
              <button type="button" className="btn" onClick={resetToPicker}>
                New game
              </button>
            )}
          </div>
        </div>

        {session.mode === "finished" && session.state.result ? (
          <div className="banner">
            <h2>{session.state.result.winner === session.human ? "Victory" : "Defeat"}</h2>
            <p>{reasonText(session.state.result.reason)}</p>
            <button type="button" className="btn primary" onClick={resetToPicker}>
              Play again
            </button>
          </div>
        ) : null}

        <BoardView
          board={session.state.board}
          human={session.human}
          selected={selected}
          legal={legal}
          setupHighlight={session.mode === "setup"}
          lastMove={session.state.lastMove}
          scheme={scheme}
          revealedIds={revealed}
          onCell={onCell}
        />

        {session.mode === "setup" && remaining ? (
          <SetupTray
            human={session.human}
            remaining={remaining}
            selectedRank={selectedRank}
            scheme={scheme}
            onSelect={(rank) => {
              playSfx("select");
              setSelectedRank(rank);
              setMessage("Selected — tap a square in your zone.");
            }}
          />
        ) : null}

        <SettingsBar
          scheme={scheme}
          onScheme={setScheme}
          muted={muted}
          onMuted={setMutedState}
        />
      </div>
    </div>
  );
}

function reasonText(reason: string): string {
  return reason.replaceAll("_", " ");
}

function rememberCombat(
  next: Session,
  setRevealedIds: Dispatch<SetStateAction<ReadonlySet<string>>>,
): void {
  const combat = next.state.lastMove?.combat;
  if (!combat) return;
  setRevealedIds((prev) => {
    const copy = new Set(prev);
    copy.add(combat.attacker.id);
    copy.add(combat.defender.id);
    return copy;
  });
}
