import { useState } from "react";
import { expectedArmySize } from "@stratego/engine";
import { loadFormation, preset, readFormation } from "../game/formations.js";
import { startSession, type Session } from "../game/session.js";
import { Button } from "./Button.js";

const storageKey = "stratego.formation.v1";
type Props = {
  session: Session;
  unplaced: number;
  onChange: (session: Session) => void;
  onMessage: (message: string) => void;
};

export function FormationTools({ session, unplaced, onChange, onMessage }: Props) {
  const [saved, setSaved] = useState(() => {
    try {
      return loadFormation(session.human, JSON.parse(localStorage.getItem(storageKey) ?? "null"));
    } catch {
      return null;
    }
  });
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(readFormation(session)));
      setSaved(session);
      onMessage("Formation saved on this device.");
    } catch {
      onMessage("Browser storage is unavailable.");
    }
  }
  const total = expectedArmySize();
  return (
    <section className="formation-tools" aria-label="Formation editor">
      <h2>
        Formation{" "}
        <small>
          {total - unplaced} / {total} placed
        </small>
      </h2>
      <progress value={total - unplaced} max={total} aria-label="Army placed" />
      <div className="formation-actions">
        {(["Balanced", "Aggressive", "Defensive"] as const).map((name) => (
          <Button
            size="small"
            key={name}
            onClick={() => {
              const next = preset(session.human, name);
              if (next) onChange(next);
            }}
          >
            {name}
          </Button>
        ))}
        <Button
          size="small"
          disabled={unplaced === total}
          onClick={() => {
            onChange(startSession(session.human));
          }}
        >
          Clear
        </Button>
        <Button size="small" disabled={unplaced !== 0} onClick={save}>
          Save
        </Button>
        <Button
          size="small"
          disabled={!saved}
          onClick={() => {
            if (saved) onChange(saved);
          }}
        >
          Restore
        </Button>
      </div>
    </section>
  );
}
