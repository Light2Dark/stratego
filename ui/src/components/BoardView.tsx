import {
  BOARD_SIZE,
  Player,
  coordKey,
  coordsEqual,
  getCell,
  isInSetupZone,
  type Board,
  type Cell,
  type Coord,
  type MoveEvent,
  type Player as PlayerId,
} from "@stratego/engine";
import { useCallback, useMemo, useRef } from "react";
import { clsx } from "clsx";
import { rankName, type LabelScheme } from "../ranks.js";
import {
  MovementTrail,
  InspectionTools,
  knownRank,
  pathForPiece,
  shouldShowMovedMark,
  shouldShowNoteMark,
  type RecallMemory,
  type RecallToggles,
} from "../recall/index.js";
import { useInspection } from "../recall/useInspection.js";
import { toBoard, toDisplay } from "../game/orientation.js";
import { MoveMark } from "./MoveMark.js";
import { PieceToken } from "./PieceToken.js";

const LONG_PRESS_MS = 480;

type Props = {
  board: Board;
  human: PlayerId;
  selected: Coord | null;
  legal: readonly Coord[];
  setupHighlight: boolean;
  lastMove: MoveEvent | null;
  scheme: LabelScheme;
  revealingCombat: boolean;
  recall: RecallMemory;
  toggles: RecallToggles;
  onCell: (coord: Coord) => void;
  /** When Notes is on, focus/long-press/select targets this piece for annotation. */
  onNoteTarget?: ((pieceId: string) => void) | undefined;
};

export function BoardView({
  board,
  human,
  selected,
  legal,
  setupHighlight,
  lastMove,
  scheme,
  revealingCombat,
  recall,
  toggles,
  onCell,
  onNoteTarget,
}: Props) {
  const flipped = human === Player.Blue;
  const legalKeys = useMemo(() => new Set(legal.map(coordKey)), [legal]);
  const moveStamp = lastMove
    ? `${coordKey(lastMove.from)}-${coordKey(lastMove.to)}-${lastMove.mover.id}`
    : null;
  const animKey = lastMove ? coordKey(lastMove.to) : null;
  const duel = revealingCombat && lastMove ? combatSquares(lastMove, flipped) : null;

  const showTools = toggles.movementHistory && !setupHighlight;
  const historyEnabled = showTools && !revealingCombat;
  const inspect = useInspection(historyEnabled);
  const preview = inspect.target ? getCell(board, inspect.target) : null;
  const previewId = preview?.kind === "piece" ? preview.piece.id : null;
  const activeInspectId = historyEnabled ? (previewId ?? inspect.pinned) : null;
  const trailPath = activeInspectId ? pathForPiece(recall, activeInspectId) : [];
  const moves = trailPath.length - 1;
  const step = previewId ? null : inspect.step;
  const longTimer = useRef<number | null>(null);
  /** Cell key whose long-press should swallow only the following same-cell click. */
  const suppressClickKey = useRef<string | null>(null);
  const touchPointer = useRef(false);

  const clearLongTimer = useCallback(() => {
    if (longTimer.current !== null) {
      window.clearTimeout(longTimer.current);
      longTimer.current = null;
    }
  }, []);

  const cells = [];
  for (let displayRow = 0; displayRow < BOARD_SIZE; displayRow++) {
    for (let displayCol = 0; displayCol < BOARD_SIZE; displayCol++) {
      const display = { row: displayRow, col: displayCol };
      const coord = toBoard(display, flipped);
      const key = coordKey(coord);
      const fighter = duel?.get(key);
      const cell: Cell | undefined = fighter
        ? { kind: "piece", piece: fighter.piece }
        : board[coord.row]?.[coord.col];
      if (!cell) continue;
      const isLake = cell.kind === "lake";
      const isSelected = selected !== null && coordsEqual(selected, coord);
      const isLegal = legalKeys.has(key);
      const isAttack = isLegal && cell.kind === "piece" && cell.piece.owner !== human;
      const inSetup = setupHighlight && isInSetupZone(human, coord);
      const west = toBoard({ row: displayRow, col: displayCol - 1 }, flipped);
      const north = toBoard({ row: displayRow - 1, col: displayCol }, flipped);
      const isMoving =
        !duel &&
        animKey === key &&
        (!lastMove?.combat ||
          lastMove.combat.kind === "attacker_wins" ||
          lastMove.combat.kind === "flag_captured");
      const markOwner =
        cell.kind === "empty" && !activeInspectId
          ? [Player.Red, Player.Blue].find((owner) => {
              const mark = recall.lastMoves[owner];
              return (
                mark && coordsEqual(mark.from, coord) && !(duel && owner === lastMove?.mover.owner)
              );
            })
          : undefined;
      const mark = markOwner && recall.lastMoves[markOwner];
      const markTo = mark ? toDisplay(mark.to, flipped) : null;
      const piece = cell.kind === "piece" ? cell.piece : null;
      const permanentlyKnown = piece !== null && knownRank(recall, piece.id, toggles) !== null;
      const revealed =
        piece !== null && (piece.owner === human || fighter !== undefined || permanentlyKnown);
      const historyEligible = historyEnabled && piece !== null;
      const showMoved = piece !== null && shouldShowMovedMark(toggles, recall, piece.id);
      const showNote = piece !== null && shouldShowNoteMark(toggles, recall, piece.id);

      cells.push(
        <button
          key={key}
          type="button"
          className={clsx("cell", {
            lake: isLake,
            fighter: !!fighter,
            defeated: fighter?.defeated,
            "lake-east": isLake && board[west.row]?.[west.col]?.kind === "lake",
            "lake-south": isLake && board[north.row]?.[north.col]?.kind === "lake",
            selected: isSelected,
            legal: isLegal,
            attack: isAttack,
            "setup-zone": inSetup,
            inspecting: Boolean(activeInspectId && piece?.id === activeInspectId),
            unmoved: moves === 0 && piece?.id === activeInspectId,
          })}
          style={fighter ? { transformOrigin: fighter.origin } : undefined}
          aria-description={
            mark && markTo
              ? `${markOwner} ${mark.combat ? "attack" : "move"} to row ${markTo.row + 1}, column ${markTo.col + 1}`
              : undefined
          }
          aria-label={cellAriaLabel(
            display,
            cell,
            human,
            revealed,
            historyEligible,
            showMoved,
            showNote,
          )}
          disabled={isLake}
          onClick={(event) => {
            if (event.detail !== 0 && suppressClickKey.current === key) {
              suppressClickKey.current = null;
              return;
            }
            suppressClickKey.current = null;
            if (inspect.touchMode && piece) {
              inspect.pin(piece.id);
              return;
            }
            if (inspect.pinned || inspect.touchMode) {
              inspect.dismiss();
              return;
            }
            if (!isLake) onCell(coord);
          }}
          onContextMenu={(e) => {
            if (!historyEligible) return;
            e.preventDefault();
            if (touchPointer.current) return;
            inspect.pin(piece.id);
          }}
          onPointerEnter={(e) => {
            if (historyEnabled && e.pointerType !== "touch") inspect.setTarget(coord);
          }}
          onPointerLeave={(e) => {
            clearLongTimer();
            if (historyEnabled && e.pointerType !== "touch") inspect.setTarget(null);
          }}
          onFocus={(e) => {
            if (historyEligible && e.currentTarget.matches(":focus-visible"))
              inspect.setTarget(coord);
            if (toggles.notes && piece) onNoteTarget?.(piece.id);
          }}
          onBlur={() => {
            inspect.setTarget(null);
          }}
          onPointerDown={(e) => {
            touchPointer.current = e.pointerType === "touch";
            suppressClickKey.current = null;
            if (e.button !== 0) return;
            const noteTarget = toggles.notes ? piece : null;
            if (!historyEligible && !noteTarget) return;
            if (e.pointerType === "mouse" && !noteTarget) return;
            // Mouse: notes can latch on press so opponent pieces are annotatable
            // without blocking the subsequent click-to-move on own pieces.
            if (e.pointerType === "mouse" && noteTarget) {
              onNoteTarget?.(noteTarget.id);
              return;
            }
            if (e.pointerType === "mouse") return;
            clearLongTimer();
            longTimer.current = window.setTimeout(() => {
              suppressClickKey.current = key;
              if (historyEligible) inspect.pin(piece.id);
              if (noteTarget) onNoteTarget?.(noteTarget.id);
              longTimer.current = null;
            }, LONG_PRESS_MS);
          }}
          onPointerUp={() => {
            clearLongTimer();
          }}
          onPointerCancel={() => {
            clearLongTimer();
            suppressClickKey.current = null;
          }}
        >
          {mark ? <MoveMark move={mark} owner={markOwner} flipped={flipped} /> : null}
          {piece ? (
            <PieceToken
              key={isMoving && moveStamp ? `${key}-${moveStamp}` : key}
              rank={piece.rank}
              owner={piece.owner}
              scheme={scheme}
              revealed={revealed}
              moving={isMoving}
              hasMoved={showMoved}
              hasNote={showNote}
            />
          ) : null}
        </button>,
      );
    }
  }

  return (
    <>
      <div className="board-shell">
        <div
          className={clsx("board", { dueling: !!duel, "show-history": trailPath.length > 0 })}
          role="group"
          aria-label="Stratego board"
        >
          {cells}
          <MovementTrail path={trailPath} step={step} flipped={flipped} />
        </div>
      </div>
      {showTools ? (
        <InspectionTools
          inspect={inspect}
          path={trailPath}
          preview={previewId !== null}
          flipped={flipped}
        />
      ) : null}
    </>
  );
}

function cellAriaLabel(
  coord: Coord,
  cell: Cell,
  human: PlayerId,
  revealed: boolean,
  historyEligible: boolean,
  hasMoved: boolean,
  hasNote: boolean,
): string {
  const base = `Row ${coord.row + 1}, column ${coord.col + 1}`;
  if (cell.kind === "lake") return `${base}, lake`;
  if (cell.kind === "empty") return `${base}, empty`;
  const side = cell.piece.owner === human ? "your" : "opponent";
  const hist = historyEligible ? ", movement history available" : "";
  const moved = hasMoved ? ", has moved" : "";
  const note = hasNote ? ", has note" : "";
  if (!revealed) return `${base}, ${side} piece, hidden${moved}${note}${hist}`;
  return `${base}, ${side} ${rankName(cell.piece.rank)}${moved}${note}${hist}`;
}

// A long-range attacker fights from the final open square on its approach.
function combatSquares({ from, to, combat }: MoveEvent, flipped: boolean) {
  if (!combat) return null;
  const approach = {
    row: to.row + Math.sign(from.row - to.row),
    col: to.col + Math.sign(from.col - to.col),
  };
  // Scale the pair around their shared edge, shifting the pivot at the board boundary.
  function pivot(a: number, b: number) {
    const midpoint = (a + b + 1) / 2;
    const anchor = midpoint <= 1 ? 0 : midpoint >= BOARD_SIZE - 1 ? BOARD_SIZE : midpoint;
    return `${(anchor - a) * 100}%`;
  }
  function origin(a: Coord, b: Coord) {
    const displayA = toDisplay(a, flipped);
    const displayB = toDisplay(b, flipped);
    return `${pivot(displayA.col, displayB.col)} ${pivot(displayA.row, displayB.row)}`;
  }
  return new Map([
    [
      coordKey(approach),
      {
        piece: combat.attacker,
        origin: origin(approach, to),
        defeated: combat.kind === "defender_wins" || combat.kind === "both_die",
      },
    ],
    [
      coordKey(to),
      {
        piece: combat.defender,
        origin: origin(to, approach),
        defeated: combat.kind !== "defender_wins",
      },
    ],
  ]);
}
