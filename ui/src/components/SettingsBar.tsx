import { isMuted, setMuted } from "../audio/sfx.js";
import type { LabelScheme } from "../ranks.js";

type Props = {
  scheme: LabelScheme;
  onScheme: (scheme: LabelScheme) => void;
  muted: boolean;
  onMuted: (muted: boolean) => void;
};

export function SettingsBar({ scheme, onScheme, muted, onMuted }: Props) {
  return (
    <div className="settings-row">
      <label>
        Labels
        <select
          value={scheme}
          onChange={(e) => {
            onScheme(e.target.value === "alternate" ? "alternate" : "default");
          }}
        >
          <option value="default">10 = Marshal</option>
          <option value="alternate">1 = Marshal</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={muted}
          onChange={(e) => {
            const next = e.target.checked;
            setMuted(next);
            onMuted(next);
          }}
        />
        Mute {isMuted() || muted ? "(on)" : ""}
      </label>
    </div>
  );
}
