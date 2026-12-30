import { Button } from "./Button.js";

type Props = {
  gameNote: string;
  onGameNote: (note: string) => void;
  pieceLabel: string | null;
  pieceNote: string;
  onPieceNote: (note: string) => void;
  onClearPieceNote: () => void;
};

const textareaClass =
  "min-h-[2.6rem] w-full resize-y rounded-[0.35rem] border border-[rgba(168,159,140,0.35)] bg-[rgba(12,8,4,0.65)] px-[0.55rem] py-[0.45rem] leading-[1.35] text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brass disabled:cursor-not-allowed disabled:opacity-55";

export function NotesPanel({
  gameNote,
  onGameNote,
  pieceLabel,
  pieceNote,
  onPieceNote,
  onClearPieceNote,
}: Props) {
  return (
    <div
      className="notes-surface mx-auto grid w-full max-w-[var(--board-max)] gap-[0.55rem] rounded-[0.5rem] px-[0.8rem] py-[0.7rem]"
      role="group"
      aria-label="Private notes"
    >
      <label className="grid gap-[0.3rem]">
        <span className="text-[0.8rem] font-semibold tracking-[0.08em] text-brass uppercase">
          Game note
        </span>
        <textarea
          className={textareaClass}
          value={gameNote}
          maxLength={500}
          rows={2}
          placeholder="Private reminder for this game…"
          onChange={(e) => {
            onGameNote(e.target.value);
          }}
        />
      </label>
      <label className="grid gap-[0.3rem]">
        <span className="text-[0.8rem] font-semibold tracking-[0.08em] text-brass uppercase">
          Piece note
          {pieceLabel ? ` — ${pieceLabel}` : ""}
        </span>
        <textarea
          className={textareaClass}
          value={pieceNote}
          maxLength={120}
          rows={2}
          disabled={pieceLabel === null}
          placeholder={
            pieceLabel ? "Private note for this piece…" : "Select or long-press a piece to annotate"
          }
          onChange={(e) => {
            onPieceNote(e.target.value);
          }}
        />
      </label>
      {pieceLabel !== null && pieceNote.trim().length > 0 ? (
        <Button className="justify-self-start" size="small" onClick={onClearPieceNote}>
          Clear piece note
        </Button>
      ) : null}
    </div>
  );
}
