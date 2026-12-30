import type { ComponentProps } from "react";

type Props = ComponentProps<"button"> & {
  variant?: "default" | "primary";
  size?: "default" | "small";
};

export function Button({
  variant = "default",
  size = "default",
  type = "button",
  className,
  ...props
}: Props) {
  return (
    <button
      type={type}
      {...props}
      className={[
        "btn-surface cursor-pointer rounded-[0.35rem] font-ui font-semibold tracking-[0.06em] text-ink uppercase disabled:cursor-not-allowed disabled:opacity-45",
        variant === "primary" && "btn-primary-surface text-[#1a1208]",
        size === "small"
          ? "px-[0.65rem] py-[0.35rem] text-[0.85rem]"
          : "px-[0.9rem] py-2 text-[0.95rem] max-[420px]:px-[0.7rem] max-[420px]:py-[0.48rem] max-[420px]:text-[0.88rem]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
