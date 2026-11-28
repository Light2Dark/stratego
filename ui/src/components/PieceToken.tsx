import { Player, type Player as PlayerId, type Rank } from "@stratego/engine";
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
}: Props) {
  const color = owner === Player.Red ? "red" : "blue";
  const faceRank = revealed ? rank : null;
  const label = faceRank !== null ? rankLabel(faceRank, scheme) : "?";

  return (
    <div
      className={`piece ${color}${faceRank !== null ? "" : " hidden-face"}${moving ? " moving" : ""}${hit ? " hit" : ""}${hasMoved ? " moved" : ""}${hasNote ? " noted" : ""}`}
      aria-hidden
    >
      <span className="glyph">{label}</span>
      {faceRank !== null ? <Sigil rank={faceRank} /> : <HiddenMark />}
      {hasMoved ? <span className="moved-mark" title="Has moved" /> : null}
      {hasNote ? <span className="note-mark" title="Has note" /> : null}
    </div>
  );
}

function HiddenMark() {
  return (
    <svg className="sigil" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 3 4 7v5c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V7l-8-4Zm0 2.2 6 3v4.5c0 3.7-2.4 6.5-6 7.6-3.6-1.1-6-3.9-6-7.6V8.2l6-3Z"
      />
    </svg>
  );
}

function Sigil({ rank }: { rank: Rank }) {
  if (rank === "flag") {
    return (
      <svg className="sigil" viewBox="0 0 24 24" aria-hidden>
        <path fill="currentColor" d="M6 3h2v18H6V3Zm3 1h9l-2 3 2 3H9V4Z" />
      </svg>
    );
  }
  if (rank === "bomb") {
    return (
      <svg className="sigil" viewBox="0 0 24 24" aria-hidden>
        <path
          fill="currentColor"
          d="M11 2h2v3h-2V2Zm7.1 2.2 1.4 1.4-2.1 2.1-1.4-1.4 2.1-2.1ZM4.5 4.5l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1ZM12 7a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z"
        />
      </svg>
    );
  }
  if (rank === "spy") {
    return (
      <svg className="sigil" viewBox="0 0 24 24" aria-hidden>
        <path
          fill="currentColor"
          d="M12 5c5 0 9 4.5 9 7s-4 7-9 7-9-4.5-9-7 4-7 9-7Zm0 2.5A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5Zm0 2A2.5 2.5 0 1 1 9.5 12 2.5 2.5 0 0 1 12 9.5Z"
        />
      </svg>
    );
  }
  return (
    <svg className="sigil" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 3 9 8H4l4 3.2L6.5 17 12 13.8 17.5 17 16 11.2 20 8h-5l-3-5Z"
      />
    </svg>
  );
}
