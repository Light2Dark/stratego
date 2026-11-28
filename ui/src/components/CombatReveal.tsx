import {
  Player,
  type CombatOutcome,
  type Piece,
  type Player as PlayerId,
} from "@stratego/engine";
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

export function CombatRevealBanner({ reveal, human, scheme }: Props) {
  return (
    <div className="combat-reveal" role="status" aria-live="polite">
      <p className="combat-reveal-title">Combat</p>
      <div className="combat-reveal-row">
        <Combatant piece={reveal.attacker} human={human} scheme={scheme} label="Attacker" />
        <span className="combat-reveal-vs">vs</span>
        <Combatant piece={reveal.defender} human={human} scheme={scheme} label="Defender" />
      </div>
      <p className="combat-reveal-outcome">{outcomeText(reveal.kind)}</p>
    </div>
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
    <div className="combat-reveal-piece">
      <PieceToken
        rank={piece.rank}
        owner={piece.owner}
        scheme={scheme}
        revealed
        size="banner"
      />
      <span className="combat-reveal-meta">
        {label}
        <strong>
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
