import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import './Design.css';
import { buildPlanById, DEFAULT_PLAN_ID, getPlanMeta, groupIntoWeeks } from './data/plans';
import { useProgress } from './hooks/useProgress';
import { usePlanStart } from './hooks/usePlanStart';
import { useAnnotations } from './hooks/useAnnotations';
import { useData } from './context/DataProvider';
import { AnnotationsProvider } from './context/annotations';
import BottomNav from './components/BottomNav';
import TodayView from './components/TodayView';
import WeekCard from './components/WeekCard';
import NotesView from './components/NotesView';
import JournalView from './components/JournalView';
const MemorizeView = lazy(() => import('./components/MemorizeView'));
const SermonView = lazy(() => import('./components/SermonView'));
import ReadView from './components/ReadView';
import ExamenView from './components/ExamenView';
import RuleView from './components/RuleView';
const YearReview = lazy(() => import('./components/YearReview'));
import ProgressView from './components/ProgressView';
const LifegroupView = lazy(() => import('./components/LifegroupView'));
import VerseActionSheet from './components/VerseActionSheet';
const SettingsView = lazy(() => import('./components/SettingsView'));
import ThemeToggle from './components/ThemeToggle';
import TranslationPicker from './components/TranslationPicker';
import PregnancySetup from './components/PregnancySetup';
import { computeStreak } from './data/streaks';

const TITLES = {
  today: 'Today',
  plan: 'Plan',
  read: 'Read',
  prayer: 'Prayer & Practice',
  memorize: 'Memorize',
  notes: 'Notes',
  lifegroup: 'Life Group',
  progress: 'Progress',
  settings: 'Settings',
};

/* The Prayer tab holds the daily spiritual practices. */
const PRAYER_SECTIONS = [
  { id: 'journal', label: 'Journal' },
  { id: 'examen', label: 'Examen' },
  { id: 'rule', label: 'Rule of Life' },
];

/* The Progress tab holds stats and the year-end look back. */
const PROGRESS_SECTIONS = [
  { id: 'stats', label: 'Stats' },
  { id: 'year', label: 'Year in Review' },
];

/* The Notes tab holds two related workspaces. */
const NOTE_SECTIONS = [
  { id: 'sermons', label: 'Sermon Notes' },
  { id: 'highlights', label: 'Verse Marks' },
];

function App() {
  const { planId, setPlanId, dueDate, startDate, setPregnancyDates, restartPregnancyFromToday } =
    useData();
  const plan = useMemo(
    () => buildPlanById(planId, { dueDate, startDate }),
    [planId, dueDate, startDate]
  );
  const planMeta = useMemo(
    () => getPlanMeta(planId, { dueDate, startDate, plan }),
    [planId, dueDate, startDate, plan]
  );
  const weeks = useMemo(() => groupIntoWeeks(plan), [plan]);
  const totalReadings = useMemo(() => plan.reduce((n, d) => n + d.readings.length, 0), [plan]);

  const { isDone, toggle, doneCount } = useProgress();
  const { setStartDate, currentDay, dayDate, weekDateRange } = usePlanStart(
    planMeta.days
  );
  const currentWeek = plan[currentDay - 1]?.week ?? Math.ceil(currentDay / 7);
  const { highlights, notes, setHighlight, setNote } = useAnnotations();
  const [tab, setTab] = useState('today');
  const [noteSection, setNoteSection] = useState('sermons');
  const [prayerSection, setPrayerSection] = useState('journal');
  const [progressSection, setProgressSection] = useState('stats');
  const [selectedVerse, setSelectedVerse] = useState(null);
  // Jump target for the Read tab — set by cross-ref links (and later deep links).
  const [readJump, setReadJump] = useState(null);
  const [pregSetup, setPregSetup] = useState(null); // null | 'switch' | 'edit' | 'required'

  // Soft pink palette while the pregnancy plan is active.
  useEffect(() => {
    const root = document.documentElement;
    if (planId === 'pregnancy') root.setAttribute('data-plan', 'pregnancy');
    else root.removeAttribute('data-plan');
    // Nudge theme-color meta (useTheme also listens via MutationObserver-free path on toggle).
    root.dispatchEvent(new Event('plan-change'));
  }, [planId]);

  // First visit on pregnancy without a due date — ask before reading.
  useEffect(() => {
    if (planId === 'pregnancy' && !dueDate && !pregSetup) {
      setPregSetup('required');
    }
  }, [planId, dueDate, pregSetup]);

  const requestPlanChange = useCallback(
    (id) => {
      if (id === 'pregnancy' && !dueDate) {
        setPregSetup('switch');
        return;
      }
      setPlanId(id);
    },
    [dueDate, setPlanId]
  );

  const openPassage = useCallback((target) => {
    setReadJump(target);
    setTab('read');
  }, []);

  const openReading = useCallback(
    (reading, returnTab = 'lifegroup') => {
      const first = reading?.chapters?.[0];
      if (!first) return;
      openPassage({
        book: first.book,
        chapter: first.chapter,
        chapters: reading.chapters,
        label: reading.label,
        readingId: reading.id,
        fullscreen: true,
        returnTab,
      });
    },
    [openPassage]
  );

  const handleFullscreenClose = useCallback(() => {
    setReadJump((jump) => {
      const back = jump?.returnTab || 'lifegroup';
      // Defer tab change so we don't update during PassageText unmount cleanup.
      queueMicrotask(() => setTab(back));
      return null;
    });
  }, []);

  const annotations = useMemo(
    () => ({ highlights, notes, onSelectVerse: setSelectedVerse, onOpenPassage: openPassage }),
    [highlights, notes, openPassage]
  );

  // Shared summary for life groups — progress only, no notes/highlights.
  // Keys must match the group_members columns exactly (they're written as-is).
  const myStats = useMemo(() => {
    const { current } = computeStreak(plan, isDone, currentDay);
    const completed = plan.filter(
      (d) => d.readings.length > 0 && d.readings.every((r) => isDone(r.id))
    ).length;
    return { current_day: currentDay, streak: current, completed_days: completed };
  }, [plan, isDone, currentDay]);

  return (
    <AnnotationsProvider value={annotations}>
      <div className="app">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <BottomNav active={tab} onChange={setTab} navSubtitle="Life Group" />

        <div className="app-body">
          <header className="app-bar">
            <div className="app-bar-brand">
              <span className="app-wordmark">Piarulli Bible</span>
              <h1>{TITLES[tab]}</h1>
            </div>
            <div className="app-bar-actions">
              <ThemeToggle />
              <button type="button" className="theme-toggle" aria-label="Settings" onClick={() => setTab('settings')} title="Settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--bg)"/><circle cx="15" cy="17" r="3" fill="var(--bg)"/></svg></button>
            </div>
          </header>

          {(tab === 'today' || tab === 'read') && <div className="app-translation-bar"><TranslationPicker /></div>}

          <main id="main-content" className="app-main" tabIndex={-1}>
            <Suspense fallback={<div className="view-loading" role="status">Opening your space…</div>}>
            <div className="view-pane" key={`${tab}-${planId}`}>
              {tab === 'settings' && <SettingsView />}
              {tab === 'today' && (
                <TodayView
                  plan={plan}
                  planMeta={planMeta}
                  dueDate={dueDate}
                  currentDay={currentDay}
                  dayDate={dayDate}
                  isDone={isDone}
                  toggle={toggle}
                  onOpenReading={(reading) => openReading(reading, 'today')}
                  onResumeReading={openPassage}
                />
              )}

              {tab === 'plan' && (
                <div className="week-list">
                  {weeks.map((weekData) => {
                    const range =
                      planId !== 'bible-year' && weekData.days?.length
                        ? (() => {
                            const fmt = (dayNum) =>
                              dayDate(dayNum).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              });
                            const first = weekData.days[0].day;
                            const last = weekData.days[weekData.days.length - 1].day;
                            return first === last ? fmt(first) : `${fmt(first)} – ${fmt(last)}`;
                          })()
                        : weekDateRange(weekData.week);
                    return (
                      <WeekCard
                        key={weekData.week}
                        weekData={weekData}
                        currentDay={currentDay}
                        dateRange={range}
                        dayDate={dayDate}
                        isDone={isDone}
                        toggle={toggle}
                        onOpenReading={(reading) => openReading(reading, 'plan')}
                      />
                    );
                  })}
                </div>
              )}

              {tab === 'read' && (
                <ReadView
                  jumpTo={readJump}
                  onFullscreenClose={handleFullscreenClose}
                  isDone={isDone}
                  toggle={toggle}
                />
              )}

              {tab === 'prayer' && (
                <>
                  <div className="filter-row section-switch">
                    {PRAYER_SECTIONS.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        className={`chip${prayerSection === sec.id ? ' active' : ''}`}
                        onClick={() => setPrayerSection(sec.id)}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>

                  {prayerSection === 'journal' && <JournalView currentDay={currentDay} />}
                  {prayerSection === 'examen' && <ExamenView />}
                  {prayerSection === 'rule' && <RuleView />}
                </>
              )}

              {tab === 'memorize' && <MemorizeView />}

              {tab === 'notes' && (
                <>
                  <div className="filter-row section-switch">
                    {NOTE_SECTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`chip${noteSection === s.id ? ' active' : ''}`}
                        onClick={() => setNoteSection(s.id)}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {noteSection === 'sermons' ? (
                    <SermonView />
                  ) : (
                    <NotesView
                      highlights={highlights}
                      notes={notes}
                      onSelectVerse={setSelectedVerse}
                      setHighlight={setHighlight}
                      setNote={setNote}
                    />
                  )}
                </>
              )}

              {tab === 'lifegroup' && (
                <LifegroupView
                  onOpenPassage={openPassage}
                  myStats={myStats}
                  totalDays={planMeta.days}
                />
              )}

              {tab === 'progress' && (
                <>
                  <div className="filter-row section-switch">
                    {PROGRESS_SECTIONS.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        className={`chip${progressSection === sec.id ? ' active' : ''}`}
                        onClick={() => setProgressSection(sec.id)}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>

                  {progressSection === 'year' ? (
                    <YearReview plan={plan} planMeta={planMeta} currentDay={currentDay} />
                  ) : (
                    <ProgressView
                      plan={plan}
                      planMeta={planMeta}
                      planId={planId}
                      setPlanId={requestPlanChange}
                      dueDate={dueDate}
                      onEditDueDate={() => setPregSetup('edit')}
                      onRestartFromToday={restartPregnancyFromToday}
                      isDone={isDone}
                      doneCount={doneCount}
                      totalReadings={totalReadings}
                      startDate={startDate}
                      setStartDate={setStartDate}
                      currentDay={currentDay}
                      currentWeek={currentWeek}
                    />
                  )}
                </>
              )}
            </div>
            </Suspense>
          </main>
        </div>

        {pregSetup && (
          <PregnancySetup
            initialDueDate={dueDate}
            preserveStart={pregSetup === 'edit'}
            existingStartDate={startDate}
            onSave={(dates) => {
              // Re-anchor to today whenever due date is set/changed so the plan
              // length matches days left from now through the due date.
              setPregnancyDates({
                dueDate: dates.dueDate,
                startDate: dates.startDate,
              });
              setPregSetup(null);
            }}
            onCancel={
              pregSetup === 'required'
                ? () => {
                    setPlanId(DEFAULT_PLAN_ID);
                    setPregSetup(null);
                  }
                : () => setPregSetup(null)
            }
          />
        )}

        {selectedVerse && (
          <VerseActionSheet
            verse={selectedVerse}
            highlight={highlights[selectedVerse.id]}
            note={notes[selectedVerse.id]}
            onHighlight={setHighlight}
            onSaveNote={setNote}
            onOpenPassage={openPassage}
            onClose={() => setSelectedVerse(null)}
          />
        )}
      </div>
    </AnnotationsProvider>
  );
}

export default App;
