import { Player, type Player as PlayerId, type Rank } from "@stratego/engine";
import { HiddenEmblem, PieceEmblem } from "../art/pieceEmblems.js";
import { clsx } from "clsx";
import { rankLabel, type LabelScheme } from "../ranks.js";

type Props = {
  rank: Rank | null;
  owner: PlayerId;
  scheme: LabelScheme;
  revealed: boolean;
  moving?: boolean;
  hit?: boolean;
  /** When true, show the recall “has moved” corner mark (display only). */
  hasMoved?: boolean;
  /** When true, show the recall “has note” corner mark (display only). */
  hasNote?: boolean;
  /** Compact size for tray / combat banner. */
  size?: "board" | "tray" | "banner";
};

export function PieceToken({
  rank,
  owner,
  scheme,
  revealed,
  moving = false,
  hit = false,
  hasMoved = false,
  hasNote = false,
  size = "board",
}: Props) {
  const color = owner === Player.Red ? "red" : "blue";
  const faceRank = revealed ? rank : null;
  const label = faceRank !== null ? rankLabel(faceRank, scheme) : "";

  // Span so the token can nest inside <button> (tray) without invalid HTML.
  return (
    <span
      className={clsx("piece", color, `size-${size}`, {
        "hidden-face": faceRank === null,
        moving,
        hit,
        moved: hasMoved,
        noted: hasNote,
      })}
      aria-hidden
    >
      <span className="piece-face">
        {faceRank !== null ? <PieceEmblem rank={faceRank} /> : <HiddenEmblem />}
      </span>
      {faceRank !== null ? <span className="rank-badge">{label}</span> : null}
      {hasMoved ? <span className="moved-mark" title="Has moved" /> : null}
      {hasNote ? <span className="note-mark" title="Has note" /> : null}
    </span>
  );
}
