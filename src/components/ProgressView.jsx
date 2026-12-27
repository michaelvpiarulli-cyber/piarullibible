import { TRACKS } from '../data/books';
import { PLANS } from '../data/plans';
import { ROMANS_SECTIONS } from '../data/romansPlan';
import { OT_SECTIONS, NT_SECTIONS } from '../data/testamentPlans';
import { computeStreak } from '../data/streaks';
import { formatPrettyDate, pregnancyWeekFromDueDate, daysLeftInPregnancy } from '../data/pregnancyDates';

const TRACK_LIST = [TRACKS.LAW_HISTORY, TRACKS.WISDOM, TRACKS.PROPHETS, TRACKS.NEW_TESTAMENT];

const TRIMESTERS = [
  { id: 't1', name: 'First trimester', weeks: [1, 13] },
  { id: 't2', name: 'Second trimester', weeks: [14, 27] },
  { id: 't3', name: 'Third trimester', weeks: [28, 40] },
];

function themedSectionStats(plan, sections, sectionStats) {
  return sections
    .map((s) => {
      const days = plan.filter((d) => d.sectionId === s.id || d.theme === s.name);
      return { name: s.name, ...sectionStats(days) };
    })
    .filter((t) => t.chapters > 0);
}

export default function ProgressView({
  plan,
  planMeta,
  planId,
  setPlanId,
  dueDate,
  onEditDueDate,
  onRestartFromToday,
  isDone,
  doneCount,
  totalReadings,
  startDate,
  setStartDate,
  currentDay,
  currentWeek,
}) {
  const pct = Math.round((doneCount / totalReadings) * 100);
  const allReadings = plan.flatMap((d) => d.readings);
  const isPregnancy = planId === 'pregnancy';

  const chaptersRead = allReadings
    .filter((r) => isDone(r.id))
    .reduce((sum, r) => sum + r.chapters.length, 0);

  const daysComplete = plan.filter(
    (d) => d.readings.length > 0 && d.readings.every((r) => isDone(r.id))
  ).length;

  const streak = computeStreak(plan, isDone, currentDay, { trackBehind: !isPregnancy });

  const sectionStats = (days) => {
    const readings = days.flatMap((d) => d.readings);
    const done = readings.filter((r) => isDone(r.id)).length;
    const chapters = readings.reduce((n, r) => n + r.chapters.length, 0);
    const chaptersDone = readings
      .filter((r) => isDone(r.id))
      .reduce((n, r) => n + r.chapters.length, 0);
    return {
      chapters,
      chaptersDone,
      pct: readings.length ? Math.round((done / readings.length) * 100) : 0,
    };
  };

  const perSection = isPregnancy
    ? TRIMESTERS.map((t) => {
        const days = plan.filter((d) => d.week >= t.weeks[0] && d.week <= t.weeks[1]);
        return { name: t.name, ...sectionStats(days) };
      }).filter((t) => t.chapters > 0)
    : planId === 'romans'
      ? ROMANS_SECTIONS.map((s, i) => {
          const days = plan.filter((d) => d.week === i + 1);
          return { name: s.name, ...sectionStats(days) };
        }).filter((t) => t.chapters > 0)
      : planId === 'old-testament'
        ? themedSectionStats(plan, OT_SECTIONS, sectionStats)
        : planId === 'new-testament'
          ? themedSectionStats(plan, NT_SECTIONS, sectionStats)
          : TRACK_LIST.map((name) => {
              const readings = allReadings.filter((r) => r.trackName === name);
              const done = readings.filter((r) => isDone(r.id)).length;
              const chapters = readings.reduce((n, r) => n + r.chapters.length, 0);
              const chaptersDone = readings
                .filter((r) => isDone(r.id))
                .reduce((n, r) => n + r.chapters.length, 0);
              return {
                name,
                chapters,
                chaptersDone,
                pct: readings.length ? Math.round((done / readings.length) * 100) : 0,
              };
            });

  return (
    <div className="progress-view">
      <div className="stat-hero">
        <span className="stat-big">{pct}%</span>
        <span className="stat-sub">
          {chaptersRead} of {planMeta.totalChapters} chapters · {doneCount} of {totalReadings}{' '}
          readings
        </span>
        <div className="progress-bar-outer">
          <div className="progress-bar-inner" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-tile">
          <span className="tile-num">{daysComplete}</span>
          <span className="tile-label">Days complete</span>
        </div>
        <div className="stat-tile">
          <span className="tile-num">{currentDay}</span>
          <span className="tile-label">of {planMeta.days} days</span>
        </div>
        <div className="stat-tile">
          <span className="tile-num">{currentWeek}</span>
          <span className="tile-label">of {planMeta.weeks} weeks</span>
        </div>
      </div>

      <h3 className="section-title">Streak</h3>
      <div className="stat-grid">
        <div className="stat-tile">
          <span className="tile-num">{streak.current}</span>
          <span className="tile-label">Current streak</span>
        </div>
        <div className="stat-tile">
          <span className="tile-num">{streak.best}</span>
          <span className="tile-label">Best streak</span>
        </div>
        <div className="stat-tile">
          <span className="tile-num">{isPregnancy ? streak.current : streak.behind}</span>
          <span className="tile-label">
            {isPregnancy ? 'Day streak' : streak.behind === 0 ? 'Caught up' : 'Days behind'}
          </span>
        </div>
      </div>

      <h3 className="section-title">By section</h3>
      <div className="track-stats">
        {perSection.map((t) => (
          <div key={t.name} className="track-stat">
            <div className="track-stat-head">
              <span className="track-stat-name">{t.name}</span>
              <span className="track-stat-count">
                {t.chaptersDone}/{t.chapters} ch
              </span>
            </div>
            <div className="progress-bar-outer thin">
              <div className="progress-bar-inner" style={{ width: `${t.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      <h3 className="section-title">Plan settings</h3>
      <div className="setting-card">
        <label className="setting-row">
          <span className="setting-label">Reading plan</span>
          <select
            className="setting-select"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            aria-label="Choose reading plan"
          >
            {PLANS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <p className="setting-blurb">{planMeta.blurb}</p>

        {isPregnancy ? (
          <>
            <div className="setting-row">
              <span className="setting-label">Due date</span>
              <button type="button" className="btn-text setting-edit" onClick={onEditDueDate}>
                {dueDate ? formatPrettyDate(dueDate) : 'Set due date'}
              </button>
            </div>
            {dueDate && (
              <div className="setting-row">
                <span className="setting-label">Pregnancy</span>
                <span className="setting-value">
                  Week {pregnancyWeekFromDueDate(dueDate)} of 40 · {daysLeftInPregnancy(dueDate)}{' '}
                  days left
                </span>
              </div>
            )}
            <div className="setting-row">
              <span className="setting-label">Reading start</span>
              <button type="button" className="btn-text setting-edit" onClick={onRestartFromToday}>
                Restart from today
              </button>
            </div>
          </>
        ) : (
          <label className="setting-row">
            <span className="setting-label">Start date</span>
            <input type="date" value={startDate} onChange={(e) => e.target.value && setStartDate(e.target.value)} />
          </label>
        )}

        <div className="setting-row">
          <span className="setting-label">Today</span>
          <span className="setting-value">
            {isPregnancy
              ? `Day ${currentDay} of ${planMeta.days}`
              : `Day ${currentDay} · Week ${currentWeek}`}
          </span>
        </div>
      </div>
    </div>
  );
}
