import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { colorValue, verseId } from '../hooks/useAnnotations';
import { useVerseAnnotations } from '../context/annotations';
import { BOOK_BY_CODE, HELLOAO_CODES, formatRef } from '../data/bookRefs';
import { useReaderPrefs, READER_TRANSLATIONS } from '../hooks/useReaderPrefs';
import StudyGuide from './StudyGuide';
import StudySheet from './StudySheet';
import ParallelPane from './ParallelPane';
import DrawCanvas from './DrawCanvas';

const INK_COLORS = [
  { id: 'ink', value: '#121212', label: 'Black' },
  { id: 'red', value: '#ff3d4d', label: 'Red' },
  { id: 'blue', value: '#2f6fd0', label: 'Blue' },
  { id: 'green', value: '#2e9e5b', label: 'Green' },
];

/** Default / memorize id — bible-api.com uses lowercase "web". */
export const TRANSLATION = 'web';
/** Fallback label when prefs haven't loaded yet. */
export const TRANSLATION_LABEL = 'WEB';

/** Default helloao.org id — WEB includes wordsOfJesus markup for red-letter text. */
export const DEFAULT_HELLOAO_TRANSLATION = 'ENGWEBP';

/** Cap how many cross-refs we surface per verse (dataset can have 30+). */
const MAX_CROSS_REFS = 10;

const textCache = new Map();
const xrefCache = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Turn helloao verse content into plain text + red-letter segments. */
function parseVerseContent(content) {
  const segments = [];
  for (const part of content || []) {
    let text = null;
    let wordsOfJesus = false;
    if (typeof part === 'string') {
      text = part.replace(/\s*\n\s*/g, ' ');
    } else if (part?.text) {
      text = String(part.text).replace(/\s*\n\s*/g, ' ');
      wordsOfJesus = Boolean(part.wordsOfJesus);
    }
    // noteId / other markers are skipped — footnotes aren't shown yet.
    if (!text) continue;

    // helloao splits speech tags from dialogue without a joining space
    // ("Jesus answered him," + "“Most…"), so insert one when needed.
    if (segments.length) {
      const prev = segments[segments.length - 1].text;
      if (!/\s$/.test(prev) && !/^\s|^[,.;:!?…”']/.test(text)) {
        text = ` ${text}`;
      }
    }
    segments.push({ text, wordsOfJesus });
  }
  const text = segments
    .map((s) => s.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
  return { segments, text };
}

async function fetchJson(url) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status}`);
      if (!(res.headers.get('content-type') || '').includes('json')) {
        throw new Error('bad response');
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      await sleep(400 * (attempt + 1));
    }
  }
  throw lastErr;
}

/** Fetch a chapter — shared with the reading quiz so both hit the same cache. */
export async function fetchChapter(book, chapter, translationId = DEFAULT_HELLOAO_TRANSLATION) {
  const reference = `${book} ${chapter}`;
  const cacheKey = `${translationId}|${reference}`;
  if (textCache.has(cacheKey)) return textCache.get(cacheKey);

  const code = HELLOAO_CODES[book];
  if (!code) throw new Error(`Unknown book: ${book}`);

  const data = await fetchJson(
    `https://bible.helloao.org/api/${translationId}/${code}/${chapter}.json`
  );

  const verses = (data.chapter?.content || [])
    .filter((item) => item.type === 'verse')
    .map((v) => {
      const { segments, text } = parseVerseContent(v.content);
      return { number: v.number, segments, text };
    });

  const result = { book, chapter, heading: reference, verses };
  textCache.set(cacheKey, result);
  return result;
}

/**
 * OpenBible.info cross-refs via helloao's open-cross-ref dataset.
 * Returns a map of verse number → top scored references.
 */
async function fetchCrossRefs(book, chapter) {
  const cacheKey = `${book}|${chapter}`;
  if (xrefCache.has(cacheKey)) return xrefCache.get(cacheKey);

  const code = HELLOAO_CODES[book];
  if (!code) return {};

  try {
    const data = await fetchJson(
      `https://bible.helloao.org/api/d/open-cross-ref/${code}/${chapter}.json`
    );
    const byVerse = {};
    for (const entry of data.chapter?.content || []) {
      const refs = (entry.references || [])
        .filter((r) => BOOK_BY_CODE[r.book]) // 66-book canon only
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .slice(0, MAX_CROSS_REFS)
        .map((r) => ({
          book: BOOK_BY_CODE[r.book],
          chapter: r.chapter,
          verse: r.verse,
          endVerse: r.endVerse,
          label: formatRef(r),
        }));
      if (refs.length) byVerse[entry.verse] = refs;
    }
    xrefCache.set(cacheKey, byVerse);
    return byVerse;
  } catch {
    // Cross-refs are additive — don't fail the whole chapter if they're down.
    xrefCache.set(cacheKey, {});
    return {};
  }
}

/**
 * The note indicator on a verse. On hover (pointer devices only) it previews
 * the note text in a fixed-position tooltip rendered to <body>, so the reader's
 * scroll container can't clip it. On touch, tapping the verse opens the sheet.
 */
function NoteFlag({ note }) {
  const [coords, setCoords] = useState(null);

  const show = (e) => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    // Clamp so a ~260px tooltip stays on screen at the edges.
    const x = Math.min(Math.max(r.left + r.width / 2, 140), window.innerWidth - 140);
    setCoords({ x, y: r.top });
  };
  const hide = () => setCoords(null);

  // Any scroll dismisses it so the fixed tooltip can't drift from the icon.
  useEffect(() => {
    if (!coords) return;
    const onScroll = () => setCoords(null);
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [coords]);

  return (
    <span className="note-flag-wrap" onMouseEnter={show} onMouseLeave={hide} onClick={hide}>
      <svg className="note-flag" viewBox="0 0 24 24" fill="currentColor" aria-label={`Note: ${note}`}>
        <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
      {coords &&
        createPortal(
          <div className="note-tooltip" style={{ left: coords.x, top: coords.y }} role="tooltip">
            <span className="note-tooltip-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              Note
            </span>
            <span className="note-tooltip-body">{note}</span>
          </div>,
          document.body
        )}
    </span>
  );
}

function VerseText({ segments }) {
  return (
    <span className="verse-content">
      {segments.map((seg, i) =>
        seg.wordsOfJesus ? (
          <span key={i} className="words-of-jesus">
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </span>
  );
}

function ReaderChapter({
  part,
  crossRefs,
  highlights,
  notes,
  onSelectVerse,
  embedded = false,
  translationLabel = TRANSLATION_LABEL,
}) {
  const [showGuide, setShowGuide] = useState(false);
  const [guideFocus, setGuideFocus] = useState(null); // { verse, text, tab }
  const [showNotes, setShowNotes] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [studyOpen, setStudyOpen] = useState(false);
  const [tool, setTool] = useState({ mode: 'pen', color: '#121212', width: 0.006 });
  const drawApi = useRef(null);
  const studyDrawApi = useRef(null);
  const registerApi = useCallback((api) => {
    drawApi.current = api;
  }, []);
  const registerStudyApi = useCallback((api) => {
    studyDrawApi.current = api;
  }, []);

  // Verse sheet (or elsewhere) can ask this chapter to open the Logos-style guide.
  useEffect(() => {
    const onStudy = (e) => {
      const { book, chapter, verse, text, tab } = e.detail || {};
      if (book !== part.book || Number(chapter) !== Number(part.chapter)) return;
      setGuideFocus({
        verse: verse ? Number(verse) : null,
        text: text || '',
        tab: tab || (verse ? 'words' : 'guide'),
      });
      setShowGuide(true);
    };
    window.addEventListener('bible-study', onStudy);
    return () => window.removeEventListener('bible-study', onStudy);
  }, [part.book, part.chapter]);

  // Notes for this chapter, in verse order, carrying verse text so tapping one
  // reopens the sheet with the right verse.
  const chapterNotes = part.verses
    .map((v) => {
      const id = verseId(part.book, part.chapter, v.number);
      return notes[id]
        ? {
            id,
            number: v.number,
            text: v.text,
            segments: v.segments,
            note: notes[id],
            color: colorValue(highlights[id]),
            crossRefs: crossRefs[v.number] || [],
          }
        : null;
    })
    .filter(Boolean);

  const openStudy = () => {
    setStudyOpen(true);
    setDrawing(false);
  };

  const closeStudy = useCallback(() => {
    setStudyOpen(false);
  }, []);

  useEffect(() => {
    if (!studyOpen) return;
    document.documentElement.classList.add('study-expanded');
    const onKey = (e) => {
      if (e.key === 'Escape') closeStudy();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('study-expanded');
      window.removeEventListener('keydown', onKey);
    };
  }, [studyOpen, closeStudy]);

  const renderVerses = (idPrefix = '') =>
    part.verses.map((v) => {
      const id = verseId(part.book, part.chapter, v.number);
      const color = colorValue(highlights[id]);
      const hasNote = Boolean(notes[id]);
      const refs = crossRefs[v.number] || [];
      const domId = `v-${idPrefix}${part.book.replace(/\s+/g, '-')}-${part.chapter}-${v.number}`;
      return (
        <span
          key={`${idPrefix}${v.number}`}
          id={domId}
          data-verse={`${part.book}|${part.chapter}|${v.number}`}
          className={`verse${hasNote ? ' has-note' : ''}${refs.length ? ' has-xrefs' : ''}`}
          style={color ? { background: color } : undefined}
          onClick={() =>
            onSelectVerse({
              id,
              text: v.text,
              segments: v.segments,
              crossRefs: refs,
            })
          }
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectVerse({
                id,
                text: v.text,
                segments: v.segments,
                crossRefs: refs,
              });
            }
          }}
        >
          <span className="verse-number">{v.number}</span>
          <VerseText segments={v.segments} />
          {refs.length > 0 && (
            <span className="xref-marker" title={`${refs.length} cross references`} aria-hidden="true">
              †
            </span>
          )}
          {hasNote && <NoteFlag note={notes[id]} />}{' '}
        </span>
      );
    });

  const inkBar = (apiRef) =>
    drawing && (
      <>
        <p className="sketch-hint">Apple Pencil only — rest your hand; fingers just scroll.</p>
        <div className="ink-bar">
          <div className="ink-group">
            {INK_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`ink-swatch${tool.color === c.value && tool.mode !== 'erase' ? ' active' : ''}`}
                style={{ background: c.value }}
                aria-label={c.label}
                onClick={() =>
                  setTool((t) => ({
                    ...t,
                    color: c.value,
                    mode: t.mode === 'erase' ? 'pen' : t.mode,
                  }))
                }
              />
            ))}
          </div>

          <div className="ink-group">
            <button
              type="button"
              className={`ink-tool${tool.mode === 'pen' ? ' active' : ''}`}
              onClick={() => setTool((t) => ({ ...t, mode: 'pen' }))}
            >
              Pen
            </button>
            <button
              type="button"
              className={`ink-tool${tool.mode === 'circle' ? ' active' : ''}`}
              onClick={() => setTool((t) => ({ ...t, mode: 'circle' }))}
            >
              Circle
            </button>
            <button
              type="button"
              className={`ink-tool${tool.mode === 'erase' ? ' active' : ''}`}
              onClick={() => setTool((t) => ({ ...t, mode: 'erase' }))}
            >
              Erase
            </button>
          </div>

          <div className="ink-group">
            <button type="button" className="ink-tool" onClick={() => apiRef.current?.undo()}>
              Undo
            </button>
          </div>
        </div>
      </>
    );

  return (
    <article className={`reader-chapter${embedded ? ' embedded' : ''}`}>
      <div className="reader-chapter-head">
        <h4 className="reader-chapter-title">
          {part.heading}
          <span className="reader-translation">{translationLabel}</span>
        </h4>
        {!embedded && (
          <button
            type="button"
            className="study-expand-corner"
            onClick={openStudy}
            aria-label="Expand chapter for study notes"
            title="Expand"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
            </svg>
          </button>
        )}
      </div>

      <div className={`chapter-page${drawing && !studyOpen ? ' drawing' : ''}`}>
        <div className="reader-ink-layer">
          <p className="reader-body">{renderVerses(embedded ? 'immersive-' : '')}</p>
          {!studyOpen && (
            <DrawCanvas
              chapterKey={part.heading}
              active={drawing}
              tool={tool}
              registerApi={registerApi}
            />
          )}
        </div>
      </div>

      {!studyOpen && inkBar(drawApi)}

      <div className="commentary-toggle-row">
        <button
          type="button"
          className={`commentary-toggle${drawing ? ' active' : ''}`}
          onClick={() => setDrawing(!drawing)}
          aria-expanded={drawing}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          {drawing ? 'Done drawing' : 'Draw'}
        </button>

        {chapterNotes.length > 0 && (
          <button
            type="button"
            className={`commentary-toggle${showNotes ? ' active' : ''}`}
            onClick={() => setShowNotes(!showNotes)}
            aria-expanded={showNotes}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            {showNotes ? 'Hide notes' : `Notes (${chapterNotes.length})`}
          </button>
        )}

        <button
          type="button"
          className={`commentary-toggle${showGuide ? ' active' : ''}`}
          onClick={() => {
            if (showGuide) {
              setShowGuide(false);
              setGuideFocus(null);
            } else {
              setGuideFocus(null);
              setShowGuide(true);
            }
          }}
          aria-expanded={showGuide}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 19.5V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-1.5Z" />
            <path d="M8 7h7M8 11h7" />
          </svg>
          {showGuide ? 'Hide study' : 'Study'}
        </button>
      </div>

      {showNotes && chapterNotes.length > 0 && (
        <div className="chapter-notes">
          {chapterNotes.map((n) => (
            <button
              key={n.id}
              type="button"
              className="chapter-note"
              onClick={() =>
                onSelectVerse({
                  id: n.id,
                  text: n.text,
                  segments: n.segments,
                  crossRefs: n.crossRefs,
                })
              }
            >
              <span className="chapter-note-num">{n.number}</span>
              <span className="chapter-note-text">{n.note}</span>
              {n.color && <span className="chapter-note-dot" style={{ background: n.color }} />}
            </button>
          ))}
        </div>
      )}

      {showGuide &&
        (embedded ? (
          <StudySheet
            open
            title="Passage Guide"
            subtitle={`${part.book} ${part.chapter}${guideFocus?.verse ? `:${guideFocus.verse}` : ''}`}
            onClose={() => {
              setShowGuide(false);
              setGuideFocus(null);
            }}
          >
            <StudyGuide
              book={part.book}
              chapter={part.chapter}
              lastVerse={part.verses[part.verses.length - 1]?.number ?? part.verses.length}
              focusVerse={guideFocus?.verse || null}
              verseText={guideFocus?.text || ''}
              initialTab={guideFocus?.tab || 'guide'}
            />
          </StudySheet>
        ) : (
          <StudyGuide
            book={part.book}
            chapter={part.chapter}
            lastVerse={part.verses[part.verses.length - 1]?.number ?? part.verses.length}
            focusVerse={guideFocus?.verse || null}
            verseText={guideFocus?.text || ''}
            initialTab={guideFocus?.tab || 'guide'}
            onClose={() => {
              setShowGuide(false);
              setGuideFocus(null);
            }}
          />
        ))}

      {!embedded &&
        studyOpen &&
        createPortal(
          <div className="study-overlay" role="dialog" aria-modal="true" aria-label={`${part.heading} study`}>
            <header className="study-overlay-bar">
              <div className="study-overlay-heading">
                <h2>
                  {part.heading}
                  <span className="reader-translation">{translationLabel}</span>
                </h2>
              </div>

              <div className="study-overlay-toolbar">
                {drawing && (
                  <div className="ink-bar study-ink-bar">
                    <div className="ink-group">
                      {INK_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={`ink-swatch${tool.color === c.value && tool.mode !== 'erase' ? ' active' : ''}`}
                          style={{ background: c.value }}
                          aria-label={c.label}
                          onClick={() =>
                            setTool((t) => ({
                              ...t,
                              color: c.value,
                              mode: t.mode === 'erase' ? 'pen' : t.mode,
                            }))
                          }
                        />
                      ))}
                    </div>
                    <div className="ink-group">
                      <button
                        type="button"
                        className={`ink-tool${tool.mode === 'pen' ? ' active' : ''}`}
                        onClick={() => setTool((t) => ({ ...t, mode: 'pen' }))}
                      >
                        Pen
                      </button>
                      <button
                        type="button"
                        className={`ink-tool${tool.mode === 'circle' ? ' active' : ''}`}
                        onClick={() => setTool((t) => ({ ...t, mode: 'circle' }))}
                      >
                        Circle
                      </button>
                      <button
                        type="button"
                        className={`ink-tool${tool.mode === 'erase' ? ' active' : ''}`}
                        onClick={() => setTool((t) => ({ ...t, mode: 'erase' }))}
                      >
                        Erase
                      </button>
                      <button type="button" className="ink-tool" onClick={() => studyDrawApi.current?.undo()}>
                        Undo
                      </button>
                    </div>
                  </div>
                )}

                <div className="study-overlay-actions">
                  <button
                    type="button"
                    className={`commentary-toggle${drawing ? ' active' : ''}`}
                    onClick={() => setDrawing(!drawing)}
                  >
                    {drawing ? 'Done drawing' : 'Draw'}
                  </button>
                  <button type="button" className="btn-secondary" onClick={closeStudy}>
                    Close
                  </button>
                </div>
              </div>
            </header>

            <div className={`study-overlay-body${drawing ? ' is-inking' : ''}`}>
              <div className={`chapter-page study-page${drawing ? ' drawing' : ''}`}>
                <div className="reader-ink-layer">
                  <p className="reader-body">{renderVerses('study-')}</p>
                  <DrawCanvas
                    chapterKey={part.heading}
                    active={drawing}
                    tool={tool}
                    registerApi={registerStudyApi}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </article>
  );
}

export default function PassageText({
  chapters,
  focusVerse,
  startFullscreen = false,
  onFullscreenClose,
  title,
  readingId = null,
  readingDone = false,
  onToggleReading = null,
}) {
  const { highlights, notes, onSelectVerse } = useVerseAnnotations();
  const {
    translationId,
    translationLabel,
    setTranslationId,
    bumpFont,
    canShrink,
    canGrow,
  } = useReaderPrefs();
  const [parts, setParts] = useState([]);
  const [xrefs, setXrefs] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  // Parent-driven fullscreen (Plan/Today opens) — avoid local state that can get stuck open.
  const immersive = Boolean(startFullscreen);
  const [parallelOpen, setParallelOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const closeImmersive = useCallback(() => {
    setParallelOpen(false);
    setGuideOpen(false);
    setToolsOpen(false);
    onFullscreenClose?.();
  }, [onFullscreenClose]);

  useEffect(() => {
    if (!immersive) return;
    const root = document.documentElement;
    root.classList.add('study-expanded');
    root.classList.add('reading-immersive-open');
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (toolsOpen) setToolsOpen(false);
        else closeImmersive();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      root.classList.remove('study-expanded');
      root.classList.remove('reading-immersive-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [immersive, closeImmersive, toolsOpen]);

  useEffect(() => {
    let cancelled = false;
    setParts([]);
    setXrefs({});
    setError(null);
    setLoading(true);

    (async () => {
      const loaded = [];
      const xrefMap = {};
      for (const c of chapters) {
        try {
          const [part, refs] = await Promise.all([
            fetchChapter(c.book, c.chapter, translationId),
            fetchCrossRefs(c.book, c.chapter),
          ]);
          if (cancelled) return;
          loaded.push(part);
          xrefMap[part.heading] = refs;
          setParts([...loaded]);
          setXrefs({ ...xrefMap });
        } catch (err) {
          if (cancelled) return;
          setError(
            err.message?.startsWith("Couldn't")
              ? err.message
              : `Couldn't load ${c.book} ${c.chapter}`
          );
          break;
        }
      }
      if (!cancelled) setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [chapters, translationId]);

  // Scroll a jumped-to verse into view once its chapter has loaded.
  useEffect(() => {
    if (!focusVerse?.book || !focusVerse?.chapter || !focusVerse?.verse) return;
    if (loading) return;
    const bookSlug = focusVerse.book.replace(/\s+/g, '-');
    const candidates = immersive
      ? [`v-immersive-${bookSlug}-${focusVerse.chapter}-${focusVerse.verse}`]
      : [`v-${bookSlug}-${focusVerse.chapter}-${focusVerse.verse}`];
    const el = candidates.map((id) => document.getElementById(id)).find(Boolean);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('verse-flash');
      const t = setTimeout(() => el.classList.remove('verse-flash'), 1600);
      return () => clearTimeout(t);
    }
  }, [focusVerse, parts, loading, immersive]);

  const heading = title || parts[0]?.heading || 'Bible';
  const status = (
    <>
      {loading && !error && (
        <div className="passage-status loading">
          Loading {parts.length ? `${parts.length + 1} of ${chapters.length}` : ''}…
        </div>
      )}
      {error && <div className="passage-status passage-error">{error}</div>}
    </>
  );

  const chapterNodes = (embedded) =>
    parts.map((part) => (
      <ReaderChapter
        key={`${embedded ? 'fs-' : ''}${part.heading}-${translationId}`}
        part={part}
        crossRefs={xrefs[part.heading] || {}}
        highlights={highlights}
        notes={notes}
        onSelectVerse={onSelectVerse}
        embedded={embedded}
        translationLabel={translationLabel}
      />
    ));

  const parallelDefault =
    translationId === 'BSB'
      ? 'eng_kjv'
      : translationId === 'ENGWEBP'
        ? 'BSB'
        : 'BSB';

  return (
    <div className="reader">
      {!immersive && (
        <>
          {chapterNodes(false)}
          {status}
        </>
      )}

      {immersive &&
        createPortal(
          <div
            className={`study-overlay reading-immersive${parallelOpen ? ' has-parallel' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={heading}
          >
            <header className="study-overlay-bar immersive-toolbar">
              <button
                type="button"
                className="immersive-back-icon"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  closeImmersive();
                }}
                aria-label="Back"
              >
                ←
              </button>
              <div className="study-overlay-heading">
                <h2>
                  {heading}
                  <button
                    type="button"
                    className="reader-translation reader-translation-btn"
                    onClick={() => setToolsOpen(true)}
                    aria-label={`Change Bible translation. Current translation: ${translationLabel}.`}
                  >
                    {translationLabel} ▾
                  </button>
                </h2>
              </div>
              <div className="study-overlay-actions immersive-tools">
                {readingId && onToggleReading && (
                  <button
                    type="button"
                    className={`tool-chip done-chip${readingDone ? ' active' : ''}`}
                    onClick={() => {
                      setToolsOpen(false);
                      onToggleReading(readingId);
                    }}
                    aria-pressed={readingDone}
                  >
                    {readingDone ? 'Done' : 'Mark done'}
                  </button>
                )}
                <button
                  type="button"
                  className={`tool-chip${toolsOpen || guideOpen || parallelOpen ? ' active' : ''}`}
                  onClick={() => setToolsOpen((v) => !v)}
                  aria-expanded={toolsOpen}
                  aria-label="Reading options"
                >
                  ···
                </button>
              </div>
            </header>
            <div className={`study-overlay-body${parallelOpen ? ' parallel-split' : ''}`}>
              <div className="reader immersive-reader">
                {chapterNodes(true)}
                {status}
              </div>
              {parallelOpen && parts[0] && (
                <ParallelPane
                  book={parts[0].book}
                  chapter={parts[0].chapter}
                  translationId={parallelDefault}
                  excludeId={translationId}
                  focusVerse={focusVerse?.verse || null}
                />
              )}
            </div>

            {toolsOpen && (
              <div className="reader-tools-sheet-root">
                <button
                  type="button"
                  className="reader-tools-scrim"
                  aria-label="Dismiss"
                  onClick={() => setToolsOpen(false)}
                />
                <div className="reader-tools-sheet" role="dialog" aria-label="Reading options">
                  <div className="more-sheet-grabber" />
                  <h3 className="more-sheet-title">Reading options</h3>

                  <div className="reader-tools-block">
                    <span className="reader-tools-label">Text size</span>
                    <div className="reader-tools-row">
                      <button
                        type="button"
                        className="tool-chip"
                        disabled={!canShrink}
                        onClick={() => bumpFont(-1)}
                        aria-label="Smaller text"
                      >
                        A−
                      </button>
                      <button
                        type="button"
                        className="tool-chip"
                        disabled={!canGrow}
                        onClick={() => bumpFont(1)}
                        aria-label="Larger text"
                      >
                        A+
                      </button>
                    </div>
                  </div>

                  <div className="reader-tools-block">
                    <span className="reader-tools-label">Bible translation</span>
                    <div className="reader-tools-grid">
                      {READER_TRANSLATIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={`tool-chip${translationId === t.id ? ' active' : ''}`}
                          onClick={() => setTranslationId(t.id)}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <p className="reader-tools-hint">
                      {READER_TRANSLATIONS.find((t) => t.id === translationId)?.name}
                    </p>
                  </div>

                  <div className="reader-tools-block">
                    <span className="reader-tools-label">Study</span>
                    <div className="reader-tools-row">
                      <button
                        type="button"
                        className={`tool-chip${guideOpen ? ' active' : ''}`}
                        onClick={() => {
                          setGuideOpen(true);
                          setToolsOpen(false);
                        }}
                      >
                        Passage Guide
                      </button>
                      <button
                        type="button"
                        className={`tool-chip${parallelOpen ? ' active' : ''}`}
                        onClick={() => {
                          setParallelOpen((v) => !v);
                          setToolsOpen(false);
                        }}
                      >
                        {parallelOpen ? 'Hide parallel' : 'Parallel'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <StudySheet
              open={guideOpen}
              title="Passage Guide"
              subtitle={heading}
              onClose={() => setGuideOpen(false)}
            >
              {parts[0] && (
                <StudyGuide
                  book={parts[0].book}
                  chapter={parts[0].chapter}
                  lastVerse={
                    parts[0].verses[parts[0].verses.length - 1]?.number ?? parts[0].verses.length
                  }
                  focusVerse={focusVerse?.verse || null}
                  verseText=""
                  initialTab="guide"
                />
              )}
            </StudySheet>
          </div>,
          document.body
        )}
    </div>
  );
}
