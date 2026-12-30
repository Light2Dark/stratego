import {
  BOARD_SIZE,
  coordsEqual,
  getPieceAt,
  type Coord,
  type Player as PlayerId,
  type Rank,
} from "@stratego/engine";
import { AnimatePresence } from "motion/react";
import { div as MotionDiv } from "motion/react-m";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playSfx } from "./audio/sfx.js";
import { BoardView } from "./components/BoardView.js";
import { Brand } from "./components/Brand.js";
import { Button } from "./components/Button.js";
import { CombatRevealBanner, type CombatRevealData } from "./components/CombatReveal.js";
import { NotesPanel } from "./components/NotesPanel.js";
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

type UiPhase = "pick" | "play";

const AI_DELAY_MS = 380;
const COMBAT_REVEAL_MS = 1600;
const appClass =
  "flex min-h-dvh flex-col items-center gap-3 px-3 pt-3 pb-5 max-[420px]:px-[0.45rem] max-[420px]:pt-2 max-[420px]:pb-4";

export function App() {
  const [phase, setPhase] = useState<UiPhase>("pick");
  const [session, setSession] = useState<Session | null>(null);
  const [selectedRank, setSelectedRank] = useState<Rank | null>(null);
  const [selected, setSelected] = useState<Coord | null>(null);
  const [scheme, setScheme] = useState<LabelScheme>("default");
  const [muted, setMutedState] = useState(false);
  const [toggles, setToggles] = useState<RecallToggles>(DEFAULT_RECALL_TOGGLES);
  const [recall, setRecall] = useState<RecallMemory>(() => emptyRecallMemory());
  /** Brief fog lift only during the combat reveal beat — not permanent recall. */
  const [flashReveal, setFlashReveal] = useState<ReadonlySet<string>>(() => new Set());
  const [combatReveal, setCombatReveal] = useState<CombatRevealData | null>(null);
  const [notePieceId, setNotePieceId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const aiEpoch = useRef(0);
  const sessionRef = useRef<Session | null>(null);
  const lastRecallMove = useRef<Session["state"]["lastMove"]>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (!session || session.mode === "setup") return;
    const event = session.state.lastMove;
    if (!event || event === lastRecallMove.current) return;
    lastRecallMove.current = event;
    setRecall((prev) => applyMoveToRecall(prev, event));
  }, [session]);

  const resetToPicker = useCallback(() => {
    aiEpoch.current += 1;
    setPhase("pick");
    setSession(null);
    setSelected(null);
    setSelectedRank(null);
    setFlashReveal(new Set());
    setCombatReveal(null);
    setRecall(emptyRecallMemory());
    setNotePieceId(null);
    lastRecallMove.current = null;
    setMessage("");
  }, []);

  const openCombatReveal = useCallback((next: Session): boolean => {
    const combat = next.state.lastMove?.combat;
    if (!combat) return false;
    setCombatReveal({
      attacker: combat.attacker,
      defender: combat.defender,
      kind: combat.kind,
    });
    setFlashReveal(new Set([combat.attacker.id, combat.defender.id]));
    setMessage(combatMessage(combat.kind));
    return true;
  }, []);

  useEffect(() => {
    if (!combatReveal) return;
    const timer = window.setTimeout(() => {
      setCombatReveal(null);
      setFlashReveal(new Set());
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
      const hadCombat = openCombatReveal(next);
      playSfx(hadCombat ? "combat" : "move");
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
  }, [session, combatReveal, openCombatReveal]);

  const onPickSide = useCallback((side: PlayerId) => {
    playSfx("ui");
    setSession(startSession(side));
    setPhase("play");
    setSelectedRank(null);
    setSelected(null);
    setMessage("Place your army in the highlighted zone.");
  }, []);

  const remaining = useMemo(() => (session ? remainingRanks(session) : null), [session]);

  const legal = useMemo(() => {
    if (!session || !selected || session.mode !== "playing") return [];
    if (combatReveal) return [];
    return legalTargets(session, selected);
  }, [session, selected, combatReveal]);

  useEffect(() => {
    if (!session || session.mode !== "finished" || !session.state.result) return;
    const won = session.state.result.winner === session.human;
    playSfx(won ? "win" : "lose");
  }, [session]);

  const onCell = useCallback(
    (coord: Coord) => {
      if (!session) return;
      if (combatReveal) return;

      if (session.mode === "setup") {
        const piece = getPieceAt(session.state, coord);
        if (piece && piece.owner === session.human) {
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
          const hadCombat = openCombatReveal(next);
          playSfx(hadCombat ? "combat" : "move");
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
    [session, selectedRank, selected, combatReveal, openCombatReveal],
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
      flashReveal.has(piece.id) ||
      (toggles.permanentReveals && permanentlyKnown);
    const side = piece.owner === session.human ? "Your" : "Opponent";
    const who = revealed ? rankName(piece.rank) : "piece";
    return `${side} ${who} · r${coord.row + 1}c${coord.col + 1}`;
  }, [session, notePieceId, toggles.notes, toggles.permanentReveals, recall, flashReveal]);

  if (phase === "pick" || !session) {
    return (
      <div className={appClass}>
        <SidePicker onPick={onPickSide} />
        <SettingsBar
          scheme={scheme}
          onScheme={setScheme}
          muted={muted}
          onMuted={setMutedState}
          toggles={toggles}
          onToggles={setToggles}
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
        : combatReveal
          ? "Combat"
          : session.state.turn === session.human
            ? "Your turn"
            : "Opponent turn";

  return (
    <div className={appClass}>
      <Brand />
      <div className="flex w-full max-w-[560px] flex-col items-stretch gap-3">
        <div className="toolbar-surface flex flex-wrap items-center justify-between gap-2 rounded-[0.45rem] px-[0.7rem] py-[0.55rem]">
          <div className="min-w-[10rem] flex-auto text-base font-medium tracking-[0.02em] text-ink max-[420px]:text-[0.92rem]">
            Playing as{" "}
            <em className="font-display font-bold tracking-[0.06em] text-brass-bright not-italic">
              {session.human === Player.Red ? "Red" : "Blue"}
            </em>
            {" · "}
            {turnLabel}
            {message ? ` — ${message}` : ""}
          </div>
          <div className="flex flex-wrap gap-[0.4rem]">
            {session.mode === "setup" ? (
              <>
                <Button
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
                    playSfx("ui");
                    setSession(next);
                    setSelected(null);
                    setRecall((prev) => seedRecallFromBoard(next.state.board, prev));
                    lastRecallMove.current = next.state.lastMove;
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
              </>
            ) : (
              <Button onClick={resetToPicker}>New game</Button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {session.mode === "finished" && session.state.result ? (
            <MotionDiv
              key="result-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="banner-surface rounded-[0.5rem] px-4 py-[0.95rem] text-center"
            >
              <h2 className="m-0 mb-[0.35rem] font-display text-[1.35rem] tracking-[0.1em] text-brass-bright uppercase">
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
          <AnimatePresence>
            {combatReveal ? (
              <CombatRevealBanner
                key="combat-reveal"
                reveal={combatReveal}
                human={session.human}
                scheme={scheme}
              />
            ) : null}
          </AnimatePresence>
          <BoardView
            board={session.state.board}
            human={session.human}
            selected={selected}
            legal={legal}
            setupHighlight={session.mode === "setup"}
            lastMove={session.state.lastMove}
            scheme={scheme}
            revealedIds={flashReveal}
            recall={recall}
            toggles={toggles}
            onCell={onCell}
            onNoteTarget={toggles.notes ? setNotePieceId : undefined}
          />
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
          toggles={toggles}
          onToggles={setToggles}
        />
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

function combatMessage(kind: CombatRevealData["kind"]): string {
  switch (kind) {
    case "attacker_wins":
      return "Attacker wins — ranks shown briefly.";
    case "defender_wins":
      return "Defender wins — ranks shown briefly.";
    case "both_die":
      return "Equal ranks — both eliminated.";
    case "flag_captured":
      return "Flag captured!";
  }
}
