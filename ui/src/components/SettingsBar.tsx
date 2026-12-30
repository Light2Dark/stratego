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

const recallOptions: ReadonlyArray<{
  key: keyof RecallToggles;
  label: string;
  title: string;
}> = [
  {
    key: "movementHistory",
    label: "Movement history",
    title: "Hover, focus, or long-press a piece to see its path this game",
  },
  {
    key: "markMoved",
    label: "Mark moved",
    title: "Show a mark on pieces that have moved at least once",
  },
  {
    key: "permanentReveals",
    label: "Permanent reveals",
    title: "Keep combat-revealed ranks visible for the rest of the game",
  },
  {
    key: "notes",
    label: "Notes",
    title: "Attach private notes to pieces or the game",
  },
];

const labelClass = "inline-flex cursor-pointer items-center gap-[0.35rem]";

export function SettingsBar({ scheme, onScheme, muted, onMuted, toggles, onToggles }: Props) {
  return (
    <div className="settings-surface flex w-full max-w-[560px] flex-wrap items-center justify-center gap-x-3 gap-y-[0.55rem] rounded-[0.4rem] px-[0.65rem] py-[0.55rem] text-[0.92rem] tracking-[0.03em] text-ink-muted">
      <label className={labelClass}>
        Labels
        <select
          className="rounded-[0.3rem] border border-[rgba(154,163,173,0.35)] bg-[#2a1c12] px-[0.35rem] py-[0.2rem] text-ink"
          value={scheme}
          onChange={(e) => {
            onScheme(e.target.value === "alternate" ? "alternate" : "default");
          }}
        >
          <option value="default">10 = Marshal</option>
          <option value="alternate">1 = Marshal</option>
        </select>
      </label>
      <label className={labelClass}>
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
      {recallOptions.map(({ key, label, title }) => (
        <label key={key} className={labelClass} title={title}>
          <input
            type="checkbox"
            checked={toggles[key]}
            onChange={(e) => {
              onToggles({ ...toggles, [key]: e.target.checked });
            }}
          />
          {label}
        </label>
      ))}
    </div>
  );
}
