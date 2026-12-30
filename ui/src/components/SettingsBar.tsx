import { scenes, type Scene } from "../art/scenes.js";
import { isMuted, setMuted } from "../audio/sfx.js";
import type { LabelScheme } from "../ranks.js";
import type { RecallToggles } from "../recall/index.js";

type Props = {
  scene: Scene;
  onScene: (scene: Scene) => void;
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
    title:
      "Hold Shift over a piece to preview. Right-click or long-press to pin. Escape dismisses.",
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

export function SettingsBar({
  scene,
  onScene,
  scheme,
  onScheme,
  muted,
  onMuted,
  toggles,
  onToggles,
}: Props) {
  return (
    <div className="settings-surface flex w-full max-w-[560px] flex-wrap items-center justify-center gap-x-3 gap-y-[0.55rem] rounded-[0.4rem] px-[0.65rem] py-[0.55rem] text-[0.92rem] tracking-[0.03em] text-ink-muted">
      <label className={labelClass}>
        Background
        <select
          value={scene.id}
          onChange={(event) => {
            const next = scenes.find((option) => option.id === event.target.value);
            if (next) onScene(next);
          }}
        >
          {scenes.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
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
