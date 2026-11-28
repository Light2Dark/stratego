import type { Rank } from "@stratego/engine";

/** Original emblem art per rank — silhouettes, not third-party assets. */
export function PieceEmblem({ rank }: { rank: Rank }) {
  switch (rank) {
    case "marshal":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 4c-2.2 0-4 2.2-4 4.5V10h8V8.5C24 6.2 22.2 4 20 4Zm-7 8 2.5 2.2L14 22h12l-1.5-7.8L27 12l-2 1.5V12H13v1.5L11 12Zm2 12v10h3l1-4h6l1 4h3V24H13Z"
          />
          <path fill="currentColor" opacity="0.55" d="M17 6.5h6l-.8 1.8h-4.4L17 6.5Z" />
        </svg>
      );
    case "general":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 5c-2 0-3.5 1.8-3.5 3.8V11h7V8.8C23.5 6.8 22 5 20 5Zm-6.5 8h13l-1.2 9H14.7L13.5 13Zm1.5 11h10v9h-3.2l-.8-3.2h-2l-.8 3.2H15v-9Z"
          />
          <circle cx="20" cy="17.5" r="1.6" fill="currentColor" opacity="0.7" />
        </svg>
      );
    case "colonel":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 5.5c-1.8 0-3.2 1.6-3.2 3.4V11h6.4V8.9c0-1.8-1.4-3.4-3.2-3.4ZM14 13h12l-1 8.5H15L14 13Zm2 10.5h8V33h-2.8l-.7-2.8h-1l-.7 2.8H16v-9.5Z"
          />
          <path fill="currentColor" opacity="0.65" d="M17.5 16h5v1.4h-5V16Zm0 2.4h5v1.3h-5v-1.3Z" />
        </svg>
      );
    case "major":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 6c-1.7 0-3 1.5-3 3.2V11h6V9.2C23 7.5 21.7 6 20 6Zm-5.5 7h11l-.9 8H15.4l-.9-8ZM15 23h10v9.5h-2.6l-.6-2.5h-3.6l-.6 2.5H15V23Z"
          />
          <path fill="currentColor" d="M20 15.2 18.2 18h3.6L20 15.2Z" />
        </svg>
      );
    case "captain":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 6.5c-1.6 0-2.8 1.4-2.8 3V11h5.6V9.5c0-1.6-1.2-3-2.8-3ZM14.5 13h11l-.8 7.5h-9.4l-.8-7.5ZM15.5 22.5h9V32h-2.4l-.5-2.2h-3.2l-.5 2.2h-2.4v-9.5Z"
          />
          <path fill="currentColor" opacity="0.7" d="M18 16.2h4v4h-4v-4Z" />
        </svg>
      );
    case "lieutenant":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 7c-1.5 0-2.6 1.2-2.6 2.7V11h5.2V9.7C22.6 8.2 21.5 7 20 7Zm-5 6h10l-.7 7H15.7L15 13Zm1.2 9h7.6V31h-2.2l-.4-2h-2.4l-.4 2h-2.2v-9Z"
          />
          <path fill="currentColor" opacity="0.6" d="M17.5 15.5h5v1.2h-5v-1.2Z" />
        </svg>
      );
    case "sergeant":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 7.5c-1.4 0-2.4 1-2.4 2.3V11h4.8V9.8c0-1.3-1-2.3-2.4-2.3ZM15.2 13h9.6l-.6 6.5h-8.4L15.2 13Zm1 8.5h7.6V30h-2l-.4-1.8h-2.8L18.2 30h-2v-8.5Z"
          />
          <path
            fill="currentColor"
            opacity="0.7"
            d="M17.2 15.2 20 17.2l2.8-2 1 1.4-3.8 2.6-3.8-2.6 1-1.4Z"
          />
        </svg>
      );
    case "miner":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M12 11h4l2 4h4l2-4h4l-3 7v3H15v-3l-3-7Zm3 12h10v2.5l2 6.5H13l2-6.5V23Z"
          />
          <path fill="currentColor" opacity="0.55" d="M18 8h4v2.5h-4V8Z" />
        </svg>
      );
    case "scout":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 6c-4.5 0-8 2.8-8 5.5 0 1.4.8 2.6 2 3.4L12 28h4l1.2-8h5.6L24 28h4l-2-13.1c1.2-.8 2-2 2-3.4C28 8.8 24.5 6 20 6Zm0 3.2c1.8 0 3.2 1 3.2 2.2S21.8 13.6 20 13.6 16.8 12.6 16.8 11.4 18.2 9.2 20 9.2Z"
          />
          <path fill="currentColor" opacity="0.5" d="M14 30h12l-1 3H15l-1-3Z" />
        </svg>
      );
    case "spy":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M20 7c3.5 0 6.5 2.2 7.5 5.2L30 14l-2.2 1.2c.1.6.2 1.2.2 1.8 0 4.4-3.6 7.5-8 7.5s-8-3.1-8-7.5c0-.6.1-1.2.2-1.8L10 14l2.5-1.8C13.5 9.2 16.5 7 20 7Zm0 4.2c-2.4 0-4.2 1.6-4.2 3.5S17.6 18.2 20 18.2s4.2-1.6 4.2-3.5S22.4 11.2 20 11.2Z"
          />
          <path fill="currentColor" opacity="0.65" d="M16 27h8v2.5l-2 3.5h-4l-2-3.5V27Z" />
        </svg>
      );
    case "bomb":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path
            fill="currentColor"
            d="M18.5 6.5h3l1 3.2 2.8-1.2 1.2 2.2-2.6 1.8H26v3h-2.2c.7 1.2 1.2 2.6 1.2 4.2 0 5-3.6 9-8 9s-8-4-8-9c0-1.6.5-3 1.2-4.2H8v-3h3.9L9.3 11.7l1.2-2.2 2.8 1.2 1.2-3.2Z"
          />
          <circle cx="20" cy="22" r="2.2" fill="currentColor" opacity="0.35" />
        </svg>
      );
    case "flag":
      return (
        <svg className="emblem" viewBox="0 0 40 40" aria-hidden>
          <path fill="currentColor" d="M12 6h2.4v28H12V6Z" />
          <path fill="currentColor" d="M14.4 7.5H30l-3.2 4.2L30 16H14.4V7.5Z" />
          <path fill="currentColor" opacity="0.45" d="M10 33h8v2.5h-8V33Z" />
        </svg>
      );
  }
}

export function HiddenEmblem() {
  return (
    <svg className="emblem hidden-emblem" viewBox="0 0 40 40" aria-hidden>
      <path
        fill="currentColor"
        d="M20 6 8 11.5v7.2c0 6.2 4.2 10.8 12 12.8 7.8-2 12-6.6 12-12.8v-7.2L20 6Zm0 3.2 9.2 4.2v5.3c0 4.6-3 8.1-9.2 9.8-6.2-1.7-9.2-5.2-9.2-9.8v-5.3L20 9.2Z"
      />
      <path
        fill="currentColor"
        opacity="0.75"
        d="M20 14.5c-2.4 0-4.2 1.6-4.2 3.8 0 1.5.8 2.7 2 3.3v2.9h4.4v-2.9c1.2-.6 2-1.8 2-3.3 0-2.2-1.8-3.8-4.2-3.8Z"
      />
    </svg>
  );
}
