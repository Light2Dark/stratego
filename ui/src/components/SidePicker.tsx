import { Player, type Player as PlayerId } from "@stratego/engine";

type Props = {
  onPick: (side: PlayerId) => void;
};

export function SidePicker({ onPick }: Props) {
  return (
    <div className="side-picker panel">
      <h1 className="brand">Stratego</h1>
      <p className="tagline">
        Choose your army. Place your forty on the parchment. Outwit a simple AI opponent.
      </p>
      <div className="side-choices">
        <button type="button" className="side-btn red" onClick={() => { onPick(Player.Red); }}>
          <div className="side-swatch" />
          <strong>Red</strong>
          <span>Bottom ranks</span>
        </button>
        <button type="button" className="side-btn blue" onClick={() => { onPick(Player.Blue); }}>
          <div className="side-swatch" />
          <strong>Blue</strong>
          <span>Top ranks</span>
        </button>
      </div>
    </div>
  );
}
