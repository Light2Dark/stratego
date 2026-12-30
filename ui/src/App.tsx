import {
  BOARD_SIZE,
  coordsEqual,
  getPieceAt,
  type Coord,
  type CombatOutcome,
  type Player as PlayerId,
  Rank,
} from "@stratego/engine";
import { AnimatePresence } from "motion/react";
import { div as MotionDiv } from "motion/react-m";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { preferredScene, rememberScene } from "./art/scenes.js";
import { isMuted, playSfx, setMuted, stopSfx } from "./audio/sfx.js";
import { BoardView } from "./components/BoardView.js";
import { ArmyReport, ArmyStrip } from "./components/ArmyReport.js";
import { FormationTools } from "./components/FormationTools.js";
import { rearrange } from "./game/formations.js";
import { clearMatch, loadMatch, saveMatch } from "./game/matchStorage.js";
import { useRoute } from "./router.js";
import { Brand } from "./components/Brand.js";
import { Button } from "./components/Button.js";
import { NotesPanel } from "./components/NotesPanel.js";
import { SettingsBar } from "./components/SettingsBar.js";
import { SetupTray } from "./components/SetupTray.js";
import { SidePicker } from "./components/SidePicker.js";
import {
  applyAiTurn,
  autoFillHuman,
  beginMatch,
  canPlaceAt,
  clearHumanPiece,
  humanSetupReady,
  legalTargets,
  opponentOf,
  placeHumanPiece,
  playHumanMove,
  remainingRanks,
  startSession,
  type Session,
} from "./game/session.js";
import { rankName, type LabelScheme } from "./ranks.js";
import {
  DEFAULT_RECALL_TOGGLES,
  applyMoveToRecall,
  emptyRecallMemory,
  pieceNoteFor,
  seedRecallFromBoard,
  setGameNote,
  setPieceNote,
  type RecallMemory,
  type RecallToggles,
} from "./recall/index.js";

const AI_DELAY_MS = 380;
const COMBAT_REVEAL_MS = 1600;
const appClass =
  "flex min-h-dvh flex-col items-center gap-3 px-3 pt-3 pb-5 max-[420px]:px-[0.45rem] max-[420px]:pt-2 max-[420px]:pb-4";

export function App() {
  const { route, navigate } = useRoute();
  const [boot] = useState(() => loadMatch());
  const [session, setSession] = useState<Session | null>(boot?.session ?? null);
  const [selectedRank, setSelectedRank] = useState<Rank | null>(null);
  const [selected, setSelected] = useState<Coord | null>(null);
  const [scene, setScene] = useState(preferredScene);
  const [scheme, setScheme] = useState<LabelScheme>("default");
  const [muted, setMutedState] = useState(isMuted);
  const [toggles, setToggles] = useState<RecallToggles>(DEFAULT_RECALL_TOGGLES);
  const [recall, setRecall] = useState<RecallMemory>(() => boot?.recall ?? emptyRecallMemory());
  const [combatReveal, setCombatReveal] = useState<CombatOutcome | null>(null);
  const [notePieceId, setNotePieceId] = useState<string | null>(null);
  const [message, setMessage] = useState(() => {
    const saved = boot?.session;
    if (!saved) return "";
    if (saved.mode === "setup") return "Place your army in the highlighted zone.";
    if (saved.mode === "finished" && saved.state.result) {
      return saved.state.result.winner === saved.human
        ? `You win — ${reasonText(saved.state.result.reason)}.`
        : `Defeat — ${reasonText(saved.state.result.reason)}.`;
    }
    return saved.state.turn === saved.human ? "Make a move." : "Opponent is thinking…";
  });
  const aiEpoch = useRef(0);
  const sessionRef = useRef<Session | null>(null);
  const lastRecallMove = useRef<Session["state"]["lastMove"]>(boot?.session.state.lastMove ?? null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (session) saveMatch(session, recall);
    else clearMatch();
  }, [session, recall]);

  useEffect(() => {
    if (route === "/setup") {
      if (!session) navigate("/", { replace: true });
      else if (session.mode !== "setup") navigate("/game", { replace: true });
    } else if (route === "/game") {
      if (!session) navigate("/", { replace: true });
      else if (session.mode === "setup") navigate("/setup", { replace: true });
    }
  }, [route, session, navigate]);

  useEffect(() => {
    document.title =
      route === "/setup" ? "Stratego · Setup" : route === "/game" ? "Stratego · Game" : "Stratego";
  }, [route]);

  useEffect(() => {
    if (!session || session.mode === "setup") return;
    const event = session.state.lastMove;
    if (!event || event === lastRecallMove.current) return;
    lastRecallMove.current = event;
    setRecall((prev) => applyMoveToRecall(prev, event));
  }, [session]);

  const resetToPicker = useCallback(() => {
    stopSfx();
    aiEpoch.current += 1;
    setSession(null);
    setSelected(null);
    setSelectedRank(null);
    setCombatReveal(null);
    setRecall(emptyRecallMemory());
    setNotePieceId(null);
    lastRecallMove.current = null;
    setMessage("");
    navigate("/", { replace: true });
  }, [navigate]);

  const presentMove = useCallback((next: Session): boolean => {
    const move = next.state.lastMove;
    if (!move?.combat) {
      playSfx("move");
      return false;
    }
    const exploded =
      move.combat.defender.rank === Rank.Bomb && move.combat.kind === "defender_wins";
    playSfx(exploded ? "bomb" : "combat");
    setCombatReveal(move.combat);
    return true;
  }, []);

  useEffect(() => {
    if (!combatReveal) return;
    const timer = window.setTimeout(() => {
      setCombatReveal(null);
      const prev = sessionRef.current;
      if (!prev) return;
      if (prev.mode === "finished" && prev.state.result) {
        setMessage(
          prev.state.result.winner === prev.human
            ? `You win — ${reasonText(prev.state.result.reason)}.`
            : `Defeat — ${reasonText(prev.state.result.reason)}.`,
        );
      } else if (prev.mode === "playing" && prev.state.turn !== prev.human) {
        setMessage("Opponent is thinking…");
      } else if (prev.mode === "playing") {
        setMessage("Make a move.");
      }
    }, COMBAT_REVEAL_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [combatReveal]);

  useEffect(() => {
    if (combatReveal) return;
    if (route !== "/game") return;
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
      const hadCombat = presentMove(next);
      if (next.mode === "finished" && next.state.result) {
        setMessage(
          next.state.result.winner === next.human
            ? `You win — ${reasonText(next.state.result.reason)}.`
            : `Defeat — ${reasonText(next.state.result.reason)}.`,
        );
      } else if (!hadCombat) {
        setMessage("Make a move.");
      }
    }, AI_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [route, session, combatReveal, presentMove]);

  const onPickSide = useCallback(
    (side: PlayerId) => {
      playSfx("ui");
      setSession(startSession(side));
      setSelectedRank(null);
      setSelected(null);
      setCombatReveal(null);
      setRecall(emptyRecallMemory());
      setNotePieceId(null);
      lastRecallMove.current = null;
      setMessage("Place your army in the highlighted zone.");
      navigate("/setup");
    },
    [navigate],
  );

  const remaining = useMemo(() => (session ? remainingRanks(session) : null), [session]);

  const legal = useMemo(() => {
    if (!session || !selected || session.mode !== "playing") return [];
    if (combatReveal) return [];
    return legalTargets(session, selected);
  }, [session, selected, combatReveal]);

  useEffect(() => {
    if (combatReveal || !session || session.mode !== "finished" || !session.state.result) return;
    const won = session.state.result.winner === session.human;
    playSfx(won ? "win" : "lose");
  }, [session, combatReveal]);

  const onCell = useCallback(
    (coord: Coord) => {
      if (!session) return;
      if (combatReveal) return;

      if (session.mode === "setup") {
        if (!canPlaceAt(session, coord)) {
          setMessage("Place only in your setup zone.");
          return;
        }
        if (selected && !coordsEqual(selected, coord)) {
          const next = rearrange(session, selected, coord);
          if (next) {
            setSession(next);
            setSelected(null);
            playSfx("place");
            setMessage("Formation updated.");
          }
          return;
        }
        const piece = getPieceAt(session.state, coord);
        if (piece && piece.owner === session.human) {
          if (!selected) {
            setSelected(coord);
            setSelectedRank(null);
            setMessage("Tap another square to move or swap. Tap again to remove.");
            playSfx("select");
            return;
          }
          setSelected(null);
          const cleared = clearHumanPiece(session, coord);
          if (cleared) {
            playSfx("select");
            setSession(cleared);
            setSelectedRank(piece.rank);
            // Pickup removes the piece from the board (new id on re-place),
            // so drop any note target that would become orphaned.
            setNotePieceId((cur) => (cur === piece.id ? null : cur));
            setMessage("Picked up — tap a square to place.");
          }
          return;
        }
        if (!selectedRank) {
          setMessage("Select a piece from the tray first.");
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
          const hadCombat = presentMove(next);
          setSession(next);
          setSelected(null);
          if (next.mode === "finished" && next.state.result) {
            setMessage(
              next.state.result.winner === next.human
                ? `You win — ${reasonText(next.state.result.reason)}.`
                : `Defeat — ${reasonText(next.state.result.reason)}.`,
            );
          } else if (!hadCombat) {
            setMessage("Opponent is thinking…");
          }
          return;
        }
      }

      if (piece && piece.owner === session.human) {
        setSelected(coord);
        setNotePieceId(piece.id);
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
    [session, selectedRank, selected, combatReveal, presentMove],
  );

  const notePieceLabel = useMemo(() => {
    if (!session || !notePieceId || !toggles.notes) return null;
    const located = findPieceLocation(session.state.board, notePieceId);
    if (!located) {
      // Captured pieces stay annotatable; setup orphans (mid-pickup) show no target.
      return session.mode === "setup" ? null : "Removed piece";
    }
    const { coord, piece } = located;
    const permanentlyKnown = Object.prototype.hasOwnProperty.call(recall.revealedRanks, piece.id);
    const revealed =
      piece.owner === session.human ||
      combatReveal?.attacker.id === piece.id ||
      combatReveal?.defender.id === piece.id ||
      (toggles.permanentReveals && permanentlyKnown);
    const side = piece.owner === session.human ? "Your" : "Opponent";
    const who = revealed ? rankName(piece.rank) : "piece";
    return `${side} ${who} · r${coord.row + 1}c${coord.col + 1}`;
  }, [session, notePieceId, toggles.notes, toggles.permanentReveals, recall, combatReveal]);

  const settingsBar = (
    <SettingsBar
      scene={scene}
      onScene={(next) => {
        setScene(next);
        rememberScene(next);
      }}
      scheme={scheme}
      onScheme={setScheme}
      muted={muted}
      onMuted={(next) => {
        setMuted(next);
        setMutedState(next);
        if (!next) playSfx("select");
      }}
      toggles={toggles}
      onToggles={setToggles}
    />
  );
  const settings =
    route === "/setup" ? (
      <section className="field-settings" aria-label="Game settings">
        <h2>Game settings</h2>
        {settingsBar}
      </section>
    ) : (
      <details className="field-settings">
        <summary>Game settings</summary>
        {settingsBar}
      </details>
    );
  const background = (
    <div
      aria-hidden="true"
      className="scene"
      data-scene={scene.id}
      style={{ backgroundImage: `url("${scene.image}")` }}
    />
  );
  if (!session || route !== (session.mode === "setup" ? "/setup" : "/game")) {
    return (
      <div className={appClass}>
        {background}
        <SidePicker onPick={onPickSide} />
        {settings}
      </div>
    );
  }

  const ready = humanSetupReady(session);
  const opponent = opponentOf(session.human);
  const turnLabel =
    session.mode === "setup"
      ? "Setup"
      : combatReveal
        ? "Combat"
        : session.mode === "finished"
          ? "Game over"
          : session.state.turn === session.human
            ? "Your turn"
            : "Opponent turn";

  return (
    <div className={appClass}>
      {background}
      <div
        className="battlefield"
        data-mode={combatReveal ? "playing" : session.mode}
        data-human={session.human.toLowerCase()}
      >
        <header className="field-header">
          <Brand />
          {session.mode === "setup" ? (
            <Button size="small" onClick={resetToPicker}>
              Back
            </Button>
          ) : null}
        </header>
        <div className="field-status" role="status">
          <h2>
            {turnLabel}
            <small>{session.human} army</small>
          </h2>
          <p>{combatReveal ? combatMessage(combatReveal, session.human) : message}</p>
        </div>
        {session.mode === "setup" && remaining ? (
          <FormationTools
            session={session}
            unplaced={Object.values(remaining).reduce((sum, n) => sum + n, 0)}
            onMessage={setMessage}
            onChange={(next) => {
              setSession(next);
              setSelected(null);
              setSelectedRank(null);
              setNotePieceId(null);
              setRecall((prev) => ({ ...emptyRecallMemory(), gameNote: prev.gameNote }));
              setMessage(
                humanSetupReady(next)
                  ? "Tap two pieces to swap their positions."
                  : "Select a piece or choose a formation.",
              );
              playSfx("formation");
            }}
          />
        ) : (
          <ArmyReport
            human={session.human}
            active={session.mode === "playing" && !combatReveal ? session.state.turn : null}
          />
        )}
        {session.mode === "setup" ? (
          <div className="deploy-actions">
            <Button
              disabled={ready}
              onClick={() => {
                const next = autoFillHuman(session);
                if (!next) {
                  setMessage("Could not auto-place.");
                  return;
                }
                playSfx("formation");
                setSession(next);
                setSelectedRank(null);
                setSelected(null);
                setMessage("Tap two pieces to swap their positions.");
              }}
            >
              Auto-place
            </Button>
            <Button
              variant="primary"
              disabled={!ready}
              onClick={() => {
                const next = beginMatch(session);
                if (!next) {
                  setMessage("Finish placing your army first.");
                  return;
                }
                playSfx("start");
                setSession(next);
                setSelected(null);
                setRecall((prev) => seedRecallFromBoard(next.state.board, prev));
                lastRecallMove.current = next.state.lastMove;
                navigate("/game", { replace: true });
                if (next.mode === "finished" && next.state.result) {
                  setMessage(
                    next.state.result.winner === next.human
                      ? `You win — ${reasonText(next.state.result.reason)}.`
                      : `Defeat — ${reasonText(next.state.result.reason)}.`,
                  );
                } else if (next.state.turn !== next.human) {
                  setMessage("Opponent moves first.");
                } else {
                  setMessage("Make a move.");
                }
              }}
            >
              Start game
            </Button>
          </div>
        ) : null}

        <AnimatePresence>
          {!combatReveal && session.mode === "finished" && session.state.result ? (
            <MotionDiv
              key="result-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="banner-surface rounded-[0.5rem] px-4 py-[0.95rem] text-center"
            >
              <h2 className="m-0 mb-[0.35rem] font-display text-[1.35rem] font-normal tracking-[0.1em] text-brass-bright uppercase">
                {session.state.result.winner === session.human ? "Victory" : "Defeat"}
              </h2>
              <p className="m-0 mb-3 text-[1.05rem] text-ink-muted">
                {reasonText(session.state.result.reason)}
              </p>
              <Button variant="primary" onClick={resetToPicker}>
                Play again
              </Button>
            </MotionDiv>
          ) : null}
        </AnimatePresence>

        <div className="board-stage">
          {session.mode !== "setup" && (
            <ArmyStrip owner={opponent} counts={recall.remaining[opponent]} scheme={scheme} />
          )}
          <BoardView
            board={session.state.board}
            human={session.human}
            selected={selected}
            legal={legal}
            setupHighlight={session.mode === "setup"}
            lastMove={session.state.lastMove}
            scheme={scheme}
            revealingCombat={combatReveal !== null}
            recall={recall}
            toggles={toggles}
            onCell={onCell}
            onNoteTarget={toggles.notes ? setNotePieceId : undefined}
          />
          {session.mode !== "setup" && (
            <ArmyStrip
              owner={session.human}
              counts={recall.remaining[session.human]}
              scheme={scheme}
            />
          )}
        </div>

        {toggles.notes ? (
          <NotesPanel
            gameNote={recall.gameNote}
            onGameNote={(note) => {
              setRecall((prev) => setGameNote(prev, note));
            }}
            pieceLabel={notePieceLabel}
            pieceNote={notePieceId ? pieceNoteFor(recall, notePieceId) : ""}
            onPieceNote={(note) => {
              if (!notePieceId) return;
              setRecall((prev) => setPieceNote(prev, notePieceId, note));
            }}
            onClearPieceNote={() => {
              if (!notePieceId) return;
              setRecall((prev) => setPieceNote(prev, notePieceId, ""));
            }}
          />
        ) : null}

        {session.mode === "setup" && remaining && !ready ? (
          <SetupTray
            human={session.human}
            remaining={remaining}
            selectedRank={selectedRank}
            scheme={scheme}
            onSelect={(rank) => {
              playSfx("select");
              setSelected(null);
              setSelectedRank(rank);
              setMessage("Selected — tap a square in your zone.");
            }}
          />
        ) : null}

        {settings}
      </div>
    </div>
  );
}

function findPieceLocation(
  board: Session["state"]["board"],
  pieceId: string,
): { coord: Coord; piece: NonNullable<ReturnType<typeof getPieceAt>> } | null {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const cell = board[row]?.[col];
      if (cell?.kind === "piece" && cell.piece.id === pieceId) {
        return { coord: { row, col }, piece: cell.piece };
      }
    }
  }
  return null;
}

function reasonText(reason: string): string {
  return reason.replaceAll("_", " ");
}

function combatMessage(combat: CombatOutcome, human: PlayerId): string {
  const describe = (piece: CombatOutcome["attacker"]) =>
    `${piece.owner === human ? "Your" : "Enemy"} ${rankName(piece.rank)}`;
  const attacker = describe(combat.attacker);
  const defender = describe(combat.defender);
  switch (combat.kind) {
    case "attacker_wins":
      return `${attacker} defeats ${defender.toLowerCase()}.`;
    case "defender_wins":
      return `${defender} stops ${attacker.toLowerCase()}.`;
    case "both_die":
      return `Both ${rankName(combat.attacker.rank)} pieces fall.`;
    case "flag_captured":
      return `${attacker} captures the flag!`;
  }
}
