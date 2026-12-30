import { Player, type CombatOutcome, type Piece, type Player as PlayerId } from "@stratego/engine";
import { div as MotionDiv } from "motion/react-m";
import { rankLabel, rankName, type LabelScheme } from "../ranks.js";
import { PieceToken } from "./PieceToken.js";

export type CombatRevealData = {
  readonly attacker: Piece;
  readonly defender: Piece;
  readonly kind: CombatOutcome["kind"];
};

type Props = {
  reveal: CombatRevealData;
  human: PlayerId;
  scheme: LabelScheme;
};

const revealMotion = {
  initial: { opacity: 0, x: "-50%", y: -8, scale: 0.97 },
  animate: { opacity: 1, x: "-50%", y: 0, scale: 1 },
  exit: { opacity: 0, x: "-50%", y: -8, scale: 0.97 },
  transition: { duration: 0.28, ease: "easeOut" },
} as const;

export function CombatRevealBanner({ reveal, human, scheme }: Props) {
  return (
    <MotionDiv
      {...revealMotion}
      className="combat-reveal-surface pointer-events-none absolute top-[0.45rem] left-1/2 z-20 w-[calc(100%-0.7rem)] max-w-[34rem] rounded-[0.45rem] px-[0.9rem] py-[0.8rem] text-center"
      role="status"
      aria-live="polite"
    >
      <p className="m-0 mb-[0.55rem] font-display text-base tracking-[0.14em] text-brass-bright uppercase [text-shadow:0_2px_0_rgba(0,0,0,0.4)]">
        Combat
      </p>
      <div className="flex flex-wrap items-center justify-center gap-[0.65rem]">
        <Combatant piece={reveal.attacker} human={human} scheme={scheme} label="Attacker" />
        <span className="font-display text-[0.95rem] tracking-[0.08em] text-brass">vs</span>
        <Combatant piece={reveal.defender} human={human} scheme={scheme} label="Defender" />
      </div>
      <p className="mt-[0.55rem] mb-0 text-base font-semibold tracking-[0.04em] text-ink">
        {outcomeText(reveal.kind)}
      </p>
    </MotionDiv>
  );
}

function Combatant({
  piece,
  human,
  scheme,
  label,
}: {
  piece: Piece;
  human: PlayerId;
  scheme: LabelScheme;
  label: string;
}) {
  const side = piece.owner === human ? "You" : "Opponent";
  const color = piece.owner === Player.Red ? "Red" : "Blue";
  return (
    <div className="flex min-w-[8rem] items-center gap-[0.45rem]">
      <PieceToken rank={piece.rank} owner={piece.owner} scheme={scheme} revealed size="banner" />
      <span className="flex flex-col items-start gap-[0.1rem] text-left text-[0.8rem] tracking-[0.03em] text-ink-muted">
        {label}
        <strong className="text-[0.92rem] font-semibold text-ink">
          {side} · {color} {rankLabel(piece.rank, scheme)} {rankName(piece.rank)}
        </strong>
      </span>
    </div>
  );
}

function outcomeText(kind: CombatOutcome["kind"]): string {
  switch (kind) {
    case "attacker_wins":
      return "Attacker wins";
    case "defender_wins":
      return "Defender wins";
    case "both_die":
      return "Both eliminated";
    case "flag_captured":
      return "Flag captured";
  }
}
