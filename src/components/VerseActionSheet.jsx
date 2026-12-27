import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HIGHLIGHT_COLORS } from '../hooks/useAnnotations';

function VersePreview({ text, segments }) {
  if (segments?.length) {
    return (
      <p className="sheet-verse-text">
        {segments.map((seg, i) =>
          seg.wordsOfJesus ? (
            <span key={i} className="words-of-jesus">
              {seg.text}
            </span>
          ) : (
            <span key={i}>{seg.text}</span>
          )
        )}
      </p>
    );
  }
  return <p className="sheet-verse-text">{text}</p>;
}

export default function VerseActionSheet({
  verse,
  highlight,
  note,
  onHighlight,
  onSaveNote,
  onOpenPassage,
  onClose,
}) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus(); };
  }, []);
  const [noteOpen, setNoteOpen] = useState(Boolean(note));
  const [draft, setDraft] = useState(note || '');

  // Re-sync when the user taps a different verse without closing the sheet.
  useEffect(() => {
    setDraft(note || '');
    setNoteOpen(Boolean(note));
  }, [verse.id, note]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = () => {
    onSaveNote(verse.id, draft);
    onClose();
  };

  const refs = verse.crossRefs || [];

  // Portal to body so the sheet stays visible in fullscreen study mode
  // (html.study-expanded hides .app with visibility: hidden).
  return createPortal(
    <>
      <dialog ref={dialogRef} className="verse-sheet" aria-label={`Actions for ${verse.id}`} onCancel={e => { e.preventDefault(); onClose(); }}>
        <div className="sheet-grabber" />

        <div className="sheet-head">
          <span className="sheet-ref">{verse.id}</span>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <VersePreview text={verse.text} segments={verse.segments} />

        <div className="swatches">
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`swatch${highlight === c.id ? ' active' : ''}`}
              style={{ background: c.value }}
              onClick={() => onHighlight(verse.id, c.id)}
              aria-label={`Highlight ${c.label}`}
              aria-pressed={highlight === c.id}
            />
          ))}
          <button
            type="button"
            className="swatch clear"
            onClick={() => onHighlight(verse.id, null)}
            aria-label="Remove highlight"
            disabled={!highlight}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {noteOpen ? (
          <div className="note-editor">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a note…"
              aria-label="Verse note"
              rows={4}
              autoFocus
            />
            <div className="note-actions">
              {note && (
                <button
                  type="button"
                  className="btn-text danger"
                  onClick={() => {
                    onSaveNote(verse.id, '');
                    onClose();
                  }}
                >
                  Delete
                </button>
              )}
              <button type="button" className="btn-text" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="btn-primary" onClick={save}>
                Save
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn-secondary" onClick={() => setNoteOpen(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            Add note
          </button>
        )}

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            // "John 3:16" → book / chapter / verse for the Passage Guide
            const m = String(verse.id || '').match(/^(.+?)\s+(\d+):(\d+)$/);
            if (m) {
              window.dispatchEvent(
                new CustomEvent('bible-study', {
                  detail: {
                    book: m[1],
                    chapter: Number(m[2]),
                    verse: Number(m[3]),
                    text: verse.text || '',
                    tab: 'words',
                  },
                })
              );
            }
            onClose();
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-1.5Z" />
            <path d="M8 7h7M8 11h7M8 15h5" />
          </svg>
          Study this verse
        </button>

        {refs.length > 0 && (
          <div className="xref-section">
            <h5 className="xref-heading">Cross references</h5>
            <div className="xref-list">
              {refs.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  className="xref-link"
                  onClick={() => {
                    onOpenPassage?.({ book: r.book, chapter: r.chapter, verse: r.verse });
                    onClose();
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </>,
    document.body
  );
}
