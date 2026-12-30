import { useEffect, useState } from "react";
import type { Coord } from "@stratego/engine";

export function useInspection(enabled: boolean) {
  const [target, setTarget] = useState<Coord | null>(null);
  const [shift, setShift] = useState(false);
  const [pinned, setPinned] = useState<string | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [touchMode, setTouchMode] = useState(false);

  function dismiss() {
    setPinned(null);
    setStep(null);
    setTouchMode(false);
    setShift(false);
  }

  function pin(id: string) {
    setPinned((prev) => (prev === id ? null : id));
    setStep(null);
  }

  useEffect(() => {
    if (!enabled) return;
    function keyDown(event: KeyboardEvent) {
      if (event.key === "Escape") dismiss();
      if (event.key === "Shift" && !event.repeat) setShift(true);
    }
    function keyUp(event: KeyboardEvent) {
      if (event.key === "Shift") setShift(false);
    }
    function outside(event: PointerEvent) {
      if (
        event.button === 0 &&
        event.target instanceof Element &&
        !event.target.closest(".board-shell, .inspection-tools")
      )
        dismiss();
    }
    function blur() {
      setShift(false);
      setTarget(null);
    }
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blur);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pointerdown", outside);
      dismiss();
    };
  }, [enabled]);

  return {
    target: shift ? target : null,
    setTarget,
    pinned,
    pin,
    step,
    setStep,
    touchMode,
    setTouchMode,
    dismiss,
  };
}
