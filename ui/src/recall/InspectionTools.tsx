import type { Coord } from "@stratego/engine";
import { toDisplay } from "../game/orientation.js";
import type { useInspection } from "./useInspection.js";

type Props = {
  inspect: ReturnType<typeof useInspection>;
  path: readonly Coord[];
  preview: boolean;
  flipped: boolean;
};

function describeMove(path: readonly Coord[], index: number, flipped: boolean) {
  const from = path[index - 1];
  const to = path[index];
  if (!from || !to) return "";
  const shownFrom = toDisplay(from, flipped);
  const shownTo = toDisplay(to, flipped);
  const dx = shownTo.col - shownFrom.col;
  const dy = shownTo.row - shownFrom.row;
  const direction = dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
  return `${direction} ${Math.abs(dx) + Math.abs(dy)}`;
}

export function InspectionTools({ inspect, path, preview, flipped }: Props) {
  const moves = path.length - 1;
  const step = inspect.step;
  return (
    <div className="inspection-tools">
      <button
        type="button"
        className="touch-inspect"
        aria-pressed={inspect.touchMode}
        onClick={() => {
          if (inspect.touchMode) inspect.dismiss();
          else inspect.setTouchMode(true);
        }}
      >
        {inspect.touchMode ? "Done" : "Inspect"}
      </button>
      {moves >= 0 ? (
        <>
          <span className="sr-only" role="status">
            {moves === 0
              ? "Unmoved"
              : path.map((_, index) => describeMove(path, index, flipped)).join(" ")}
          </span>
          {preview ? null : (
            <>
              {moves > 1 ? (
                <button
                  type="button"
                  aria-label="Previous move"
                  disabled={step === 1}
                  onClick={() => {
                    inspect.setStep(step === null ? moves : step - 1);
                  }}
                >
                  ←
                </button>
              ) : null}
              <span>
                {step !== null
                  ? `${step}/${moves} · ${describeMove(path, step, flipped)}`
                  : moves === 0
                    ? "Unmoved"
                    : `${moves} ${moves === 1 ? "move" : "moves"}`}
              </span>
              {moves > 1 ? (
                <button
                  type="button"
                  aria-label="Next move"
                  disabled={step === moves}
                  onClick={() => {
                    inspect.setStep(step === null ? 1 : step + 1);
                  }}
                >
                  →
                </button>
              ) : null}
              {step !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    inspect.setStep(null);
                  }}
                >
                  All
                </button>
              ) : null}
              <button type="button" aria-label="Unpin history" onClick={inspect.dismiss}>
                ×
              </button>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
