type Props = {
  gameNote: string;
  onGameNote: (note: string) => void;
  pieceLabel: string | null;
  pieceNote: string;
  onPieceNote: (note: string) => void;
  onClearPieceNote: () => void;
};

export function NotesPanel({
  gameNote,
  onGameNote,
  pieceLabel,
  pieceNote,
  onPieceNote,
  onClearPieceNote,
}: Props) {
  return (
    <div className="notes-panel" role="group" aria-label="Private notes">
      <label className="notes-field">
        <span className="notes-heading">Game note</span>
        <textarea
          value={gameNote}
          maxLength={500}
          rows={2}
          placeholder="Private reminder for this game…"
          onChange={(e) => {
            onGameNote(e.target.value);
          }}
        />
      </label>
      <label className="notes-field">
        <span className="notes-heading">
          Piece note
          {pieceLabel ? ` — ${pieceLabel}` : ""}
        </span>
        <textarea
          value={pieceNote}
          maxLength={120}
          rows={2}
          disabled={pieceLabel === null}
          placeholder={
            pieceLabel
              ? "Private note for this piece…"
              : "Select or long-press a piece to annotate"
          }
          onChange={(e) => {
            onPieceNote(e.target.value);
          }}
        />
      </label>
      {pieceLabel !== null && pieceNote.trim().length > 0 ? (
        <button type="button" className="btn notes-clear" onClick={onClearPieceNote}>
          Clear piece note
        </button>
      ) : null}
    </div>
  );
}
