import { isMuted, setMuted } from "../audio/sfx.js";
import type { LabelScheme } from "../ranks.js";
import type { RecallToggles } from "../recall/index.js";

type Props = {
  scheme: LabelScheme;
  onScheme: (scheme: LabelScheme) => void;
  muted: boolean;
  onMuted: (muted: boolean) => void;
  toggles: RecallToggles;
  onToggles: (toggles: RecallToggles) => void;
};

export function SettingsBar({
  scheme,
  onScheme,
  muted,
  onMuted,
  toggles,
  onToggles,
}: Props) {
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
      <label title="Hover, focus, or long-press a piece to see its path this game">
        <input
          type="checkbox"
          checked={toggles.movementHistory}
          onChange={(e) => {
            onToggles({ ...toggles, movementHistory: e.target.checked });
          }}
        />
        Movement history
      </label>
      <label title="Show a mark on pieces that have moved at least once">
        <input
          type="checkbox"
          checked={toggles.markMoved}
          onChange={(e) => {
            onToggles({ ...toggles, markMoved: e.target.checked });
          }}
        />
        Mark moved
      </label>
      <label title="Keep combat-revealed ranks visible for the rest of the game">
        <input
          type="checkbox"
          checked={toggles.permanentReveals}
          onChange={(e) => {
            onToggles({ ...toggles, permanentReveals: e.target.checked });
          }}
        />
        Permanent reveals
      </label>
      <label title="Attach private notes to pieces or the game">
        <input
          type="checkbox"
          checked={toggles.notes}
          onChange={(e) => {
            onToggles({ ...toggles, notes: e.target.checked });
          }}
        />
        Notes
      </label>
    </div>
  );
}
