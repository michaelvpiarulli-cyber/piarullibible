import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getStudiesInOrder,
  getStudyById,
  getCurrentStudy,
  listSeries,
  describeRomansWeek,
  romansChapterWindow,
  guzikRomansChapterUrl,
  ROMANS_ABOUT,
} from '../data/lifegroupStudies';
import { parsePassage } from '../data/bookRefs';
import PrayerRequestsPanel from './PrayerRequestsPanel';
import GroupView from './GroupView';

const NOTES_KEY = 'bible-plan-lifegroup-notes';
// Older builds stored the last opened guide here. Read it for Epic of Eden.
// Do not write it, so a visit to Romans does not erase that choice.
const STUDY_KEY = 'bible-plan-lifegroup-study';
const SERIES_STUDY_KEY = 'bible-plan-lifegroup-series-study';
const SECTION_KEY = 'bible-plan-lifegroup-section';

const SECTIONS = [
  { id: 'study', label: 'Reading plan' },
  { id: 'prayer', label: 'Prayer requests' },
  { id: 'groups', label: 'Groups' },
];

function loadNotes() {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function loadSeriesStudy() {
  try {
    const raw = JSON.parse(localStorage.getItem(SERIES_STUDY_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function legacyStudyIdFor(series) {
  try {
    const saved = localStorage.getItem(STUDY_KEY);
    const study = saved && getStudyById(saved);
    if (study?.series === series) return study.id;
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * Romans opens on this week's chapter. A saved later chapter (someone reading
 * ahead) is kept. Earlier chapters advance with the week. Other series keep
 * the last pick, including the pre-Romans choice, without rewriting it.
 */
function studyIdForSeries(series, map = loadSeriesStudy()) {
  if (series === 'Romans') {
    const current = getCurrentStudy();
    const picked = map[series] ? getStudyById(map[series]) : null;
    if (picked?.series === 'Romans' && current && picked.chapter > current.chapter) {
      return picked.id;
    }
    return current?.id || getStudiesInOrder('Romans')[0]?.id || null;
  }
  const picked = map[series] ? getStudyById(map[series]) : null;
  if (picked?.series === series) return picked.id;
  return legacyStudyIdFor(series) || getStudiesInOrder(series)[0]?.id || null;
}

/** Turn a study ref into a Read jump target (multi-chapter ranges expanded). */
function jumpFromRef(ref) {
  const parsed = parsePassage(ref);
  if (!parsed) return null;
  return {
    book: parsed.book,
    chapter: parsed.chapter,
    verse: parsed.verse,
    chapters: parsed.chapters || [{ book: parsed.book, chapter: parsed.chapter }],
    label: ref,
    fullscreen: true,
    returnTab: 'lifegroup',
  };
}

function initialSection() {
  try {
    const saved = localStorage.getItem(SECTION_KEY);
    if (saved && SECTIONS.some((s) => s.id === saved)) return saved;
  } catch {
    /* ignore */
  }
  return 'study';
}

function SectionSwitch({ section, onChange }) {
  return (
    <div className="filter-row section-switch" role="tablist" aria-label="Life group section">
      {SECTIONS.map((s) => (
        <button
          key={s.id}
          type="button"
          role="tab"
          aria-selected={section === s.id}
          className={`chip${section === s.id ? ' active' : ''}`}
          onClick={() => onChange(s.id)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Life group home — reading plans, prayer requests, and groups.
 */
export default function LifegroupView({ onOpenPassage, myStats, totalDays = 364 }) {
  const userPicked = useRef(false);
  const currentChipRef = useRef(null);
  const jumpRef = useRef(null);
  const [section, setSection] = useState(initialSection);
  const [studyId, setStudyId] = useState(() => studyIdForSeries('Romans'));
  const [openId, setOpenId] = useState(null);
  const [notes, setNotes] = useState(loadNotes);

  const study = useMemo(() => getStudyById(studyId), [studyId]);
  const romansWeek = describeRomansWeek();
  const seriesList = useMemo(() => listSeries(), []);
  const studiesOrdered = useMemo(() => getStudiesInOrder(study?.series), [study?.series]);

  const selectSeries = (name) => {
    if (!name || name === study?.series) return;
    userPicked.current = true;
    setStudyId(studyIdForSeries(name));
  };

  const selectStudy = (id) => {
    userPicked.current = true;
    setStudyId(id);
  };

  useEffect(() => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    if (!userPicked.current || !study?.series || !studyId) return;
    try {
      const map = loadSeriesStudy();
      map[study.series] = studyId;
      localStorage.setItem(SERIES_STUDY_KEY, JSON.stringify(map));
    } catch {
      /* ignore */
    }
  }, [studyId, study]);

  useEffect(() => {
    // Chapter 1 already sits at the start of the row. Only slide later weeks into view.
    if (!romansWeek.chapter || romansWeek.chapter <= 1) return;
    currentChipRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [study?.series, romansWeek.chapter]);

  useEffect(() => {
    const bar = document.querySelector('.app-bar');
    if (!bar) return undefined;
    const apply = () => {
      const h = Math.ceil(bar.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--app-bar-h', `${h}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(bar);
    window.addEventListener('resize', apply);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', apply);
    };
  }, []);

  const scrollToStudySection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    localStorage.setItem(SECTION_KEY, section);
  }, [section]);

  useEffect(() => {
    setOpenId(null);
  }, [studyId]);

  if (section === 'prayer') {
    return (
      <div className="lifegroup-view">
        <SectionSwitch section={section} onChange={setSection} />
        <PrayerRequestsPanel myStats={myStats} />
      </div>
    );
  }

  if (section === 'groups') {
    return (
      <div className="lifegroup-view">
        <SectionSwitch section={section} onChange={setSection} />
        <header className="lifegroup-section-intro">
          <h2>Your groups</h2>
          <p>Create or join life groups to share reading progress and cheer each other on.</p>
        </header>
        <GroupView myStats={myStats} totalDays={totalDays} />
      </div>
    );
  }

  if (!study) {
    return (
      <div className="empty-state">
        <p className="empty-title">No studies yet</p>
        <p className="empty-sub">Life group reading plans will show up here.</p>
      </div>
    );
  }

  const studyNotes = notes[study.id] || {};
  let weekLabel = 'Study';
  if (study.series === 'Romans') {
    if (study.chapter === romansWeek.chapter) {
      weekLabel = romansWeek.displayAsCurrent
        ? 'This week'
        : romansWeek.status === 'after'
          ? 'Last chapter'
          : 'First chapter';
    } else if (study.chapter < romansWeek.chapter) {
      weekLabel = 'Earlier';
    } else {
      weekLabel = 'Upcoming';
    }
  }
  const weekSpan = study.series === 'Romans' ? romansChapterWindow(study.chapter).label : null;
  const guzikChapter = study.chapter;
  const guzikHref =
    study.series === 'Romans' && guzikChapter ? guzikRomansChapterUrl(guzikChapter) : null;
  const guzikLabel =
    guzikChapter === romansWeek.chapter
      ? "Read Guzik on this week's chapter"
      : `Read Guzik on Romans ${guzikChapter}`;

  const setAnswer = (questionId, value) => {
    setNotes((prev) => ({
      ...prev,
      [study.id]: {
        ...(prev[study.id] || {}),
        [questionId]: value,
      },
    }));
  };

  const openRef = (ref) => {
    const jump = jumpFromRef(ref);
    if (jump) onOpenPassage?.(jump);
  };

  return (
    <div className="lifegroup-view">
      <SectionSwitch section={section} onChange={setSection} />

      {seriesList.length > 1 && (
        <div className="lifegroup-week-bar">
          <p className="lifegroup-week-label">Series</p>
          <div className="filter-row section-switch lifegroup-series" role="tablist" aria-label="Life group series">
            {seriesList.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={study.series === name}
                className={`chip${study.series === name ? ' active' : ''}`}
                onClick={() => selectSeries(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {studiesOrdered.length > 1 && (
        <div className="lifegroup-week-bar">
          <p className="lifegroup-week-label">
            {study.series}
            {study.series === 'Romans' ? ' · One chapter a week' : ' · Chapters'}
          </p>
          <div
            className="filter-row section-switch lifegroup-weeks"
            role="tablist"
            aria-label="Study chapter"
          >
            {studiesOrdered.map((s) => {
              const active = studyId === s.id;
              const isCurrentChapter = s.series === 'Romans' && s.chapter === romansWeek.chapter;
              const thisWeek = isCurrentChapter && romansWeek.displayAsCurrent;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  ref={isCurrentChapter ? currentChipRef : undefined}
                  className={`chip${active ? ' active' : ''}${isCurrentChapter ? ' this-week' : ''}`}
                  onClick={() => selectStudy(s.id)}
                >
                  {thisWeek ? `This week · ${s.chapter}` : `${s.chapter}`}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <header className="lifegroup-hero">
        <span className="eyebrow">
          {weekLabel} · {study.series} · Chapter {study.chapter}
        </span>
        <h2>{study.title}</h2>
        {weekSpan && <p className="lifegroup-week-span">{weekSpan}</p>}
        <p className="lifegroup-blurb">{study.blurb}</p>
        <p className="lifegroup-author">{study.guideLabel || `Discussion guide · ${study.author}`}</p>
      </header>

      {study.series === 'Romans' && (
        <nav className="lifegroup-jump" ref={jumpRef} aria-label="On this page">
          {[
            { id: 'lg-about', label: 'About' },
            study.context?.length ? { id: 'lg-context', label: 'Context' } : null,
            study.flow?.length ? { id: 'lg-flow', label: 'Flow' } : null,
            { id: 'lg-verses', label: 'Verses' },
            study.words?.length ? { id: 'lg-words', label: 'Words' } : null,
            study.questions?.length ? { id: 'lg-questions', label: 'Questions' } : null,
            study.closingPrayer ? { id: 'lg-prayer', label: 'Prayer' } : null,
          ]
            .filter(Boolean)
            .map((item) => (
              <button key={item.id} type="button" className="chip" onClick={() => scrollToStudySection(item.id)}>
                {item.label}
              </button>
            ))}
        </nav>
      )}

      {study.series === 'Romans' && (
        <details id="lg-about" key={study.id} className="lifegroup-card lifegroup-about lifegroup-anchor">
          <summary>{ROMANS_ABOUT.title}</summary>
          {ROMANS_ABOUT.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 48)} className="lifegroup-card-body">
              {paragraph}
            </p>
          ))}
        </details>
      )}

      {study.context?.length > 0 && (
        <section id="lg-context" className="lifegroup-card lifegroup-anchor">
          <h3 className="lifegroup-card-title">Where this chapter sits</h3>
          {study.context.map((paragraph) => (
            <p key={paragraph.slice(0, 48)} className="lifegroup-card-body">
              {paragraph}
            </p>
          ))}
        </section>
      )}

      {study.flow?.length > 0 && (
        <section id="lg-flow" className="lifegroup-card lifegroup-anchor">
          <h3 className="lifegroup-card-title">How the chapter moves</h3>
          <ol className="lifegroup-outline">
            {study.flow.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      {study.bigIdea && (
        <section className="lifegroup-card">
          <h3 className="lifegroup-card-title">Big idea</h3>
          <p className="lifegroup-card-body">{study.bigIdea}</p>
        </section>
      )}

      <section id="lg-verses" className="lifegroup-card lifegroup-anchor">
        <h3 className="lifegroup-card-title">Scripture to open</h3>
        <ul className="lifegroup-refs">
          {study.scriptureFocus.map((s) => {
            const canOpen = Boolean(onOpenPassage && jumpFromRef(s.ref));
            return (
              <li key={s.ref}>
                {canOpen ? (
                  <button
                    type="button"
                    className="lifegroup-ref-btn"
                    onClick={() => openRef(s.ref)}
                  >
                    <span className="lifegroup-ref-main">
                      <strong>{s.ref}</strong>
                      <span className="lifegroup-ref-open" aria-hidden="true">
                        Open →
                      </span>
                    </span>
                    <span className="lifegroup-ref-note">{s.note}</span>
                  </button>
                ) : (
                  <>
                    <strong>{s.ref}</strong>
                    <span>{s.note}</span>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {study.words?.length > 0 && (
        <section id="lg-words" className="lifegroup-card lifegroup-anchor">
          <h3 className="lifegroup-card-title">Words to notice</h3>
          <dl className="lifegroup-words">
            {study.words.map((word) => (
              <div key={word.term}>
                <dt>{word.term}</dt>
                <dd>{word.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {study.sections?.map((sectionBlock) => (
        <section key={sectionBlock.title} className="lifegroup-card">
          <h3 className="lifegroup-card-title">{sectionBlock.title}</h3>
          {sectionBlock.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="lifegroup-card-body">
              {paragraph}
            </p>
          ))}
          {sectionBlock.items?.length > 0 && (
            <ul className="lifegroup-outline">
              {sectionBlock.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {study.icebreaker && (
        <section className="lifegroup-card icebreaker">
          <h3 className="lifegroup-card-title">Icebreaker</h3>
          <p className="lifegroup-card-body">{study.icebreaker}</p>
        </section>
      )}

      {study.questions?.length > 0 && (
      <ol id="lg-questions" className="lifegroup-questions lifegroup-anchor">
        {study.questions.map((q, i) => {
          const open = openId === q.id;
          return (
            <li key={q.id} className={`lifegroup-q${open ? ' open' : ''}`}>
              <button
                type="button"
                className="lifegroup-q-toggle"
                onClick={() => setOpenId(open ? null : q.id)}
                aria-expanded={open}
              >
                <span className="lifegroup-q-num">{i + 1}</span>
                <span className="lifegroup-q-prompt">{q.prompt}</span>
                <span className="lifegroup-q-chevron" aria-hidden="true">
                  {open ? '−' : '+'}
                </span>
              </button>

              {open && (
                <div className="lifegroup-q-body">
                  {q.followUp && (
                    <p className="lifegroup-followup">
                      <span>Go deeper</span>
                      {q.followUp}
                    </p>
                  )}
                  <label className="lifegroup-notes-label" htmlFor={`note-${q.id}`}>
                    Your notes (stays on this phone)
                  </label>
                  <textarea
                    id={`note-${q.id}`}
                    className="lifegroup-notes"
                    rows={3}
                    value={studyNotes[q.id] || ''}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="Jot a thought before or during discussion…"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      )}

      {study.closingPrayer && (
        <section id="lg-prayer" className="lifegroup-card closing lifegroup-anchor">
          <h3 className="lifegroup-card-title">Closing prayer</h3>
          <p className="lifegroup-prayer">{study.closingPrayer}</p>
        </section>
      )}

      {study.series === 'Romans' && guzikHref && (
        <section className="lifegroup-card lifegroup-source">
          <p className="lifegroup-credit">
            These notes draw on David Guzik’s Enduring Word commentary. They are written for this group and are not his text.
          </p>
          <a className="lifegroup-external" href={guzikHref} target="_blank" rel="noreferrer">
            {guzikLabel}
          </a>
        </section>
      )}
    </div>
  );
}
