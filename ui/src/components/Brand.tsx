import emblem from "../art/atlas/emblem.svg";

export function Brand() {
  return (
    <h1 className="m-0 mt-1 flex animate-[brand-in_0.7s_ease-out_both] items-center justify-center gap-[0.42em] font-ui text-[clamp(1.5rem,5.5vw,2.15rem)] font-bold tracking-[0.1em] text-white uppercase [text-shadow:0_1px_0_rgba(255,240,180,0.25),0_3px_0_rgba(0,0,0,0.45),0_8px_18px_rgba(0,0,0,0.4)]">
      <img
        src={emblem}
        alt=""
        aria-hidden="true"
        className="h-[1.22em] w-[1.22em] flex-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]"
      />
      <span>Stratego</span>
    </h1>
  );
}
