import { useEffect, useState } from 'react';
import ReadingRow from './ReadingRow';
import DayQuiz from './DayQuiz';
import { prayerForDay } from '../data/prayers';
import { pregnancyStageForDay } from '../data/pregnancyStages';
import { pregnancyDayFromDueDate, pregnancyWeekFromDueDate } from '../data/pregnancyDates';
import { computeStreak } from '../data/streaks';
import { BOOKS } from '../data/books';

export default function TodayView({
  plan,
  planMeta,
  dueDate,
  currentDay,
  dayDate,
  isDone,
  toggle,
  onOpenReading,
  onResumeReading,
}) {
  const [selectedDay, setSelectedDay] = useState(currentDay);
  const [expandedId, setExpandedId] = useState(null);
  const [lastRead] = useState(() => {
    try { const last = JSON.parse(localStorage.getItem('bible-plan-last-read')); const meta = BOOKS.find(b => b.name === last?.book); return meta && Number.isInteger(last.chapter) && last.chapter > 0 && last.chapter <= meta.chapters ? last : null; } catch { return null; }
  });

  const streak = computeStreak(plan, isDone, currentDay, {
    trackBehind: planMeta?.id !== 'pregnancy',
  });
  const totalDays = planMeta?.days ?? plan.length;

  // If the plan's start date changes, follow it back to the real "today".
  useEffect(() => {
    setSelectedDay(currentDay);
  }, [currentDay]);

  // Keep the selected day in range when switching plans.
  useEffect(() => {
    setSelectedDay((d) => Math.min(Math.max(d, 1), totalDays));
  }, [totalDays]);

  const dayData = plan[selectedDay - 1];
  if (!dayData) return null;

  const isPregnancy = planMeta?.id === 'pregnancy';
  // Gestational week from due date + this day’s calendar date (not catalog index).
  const pregnancyWeek =
    isPregnancy && dueDate
      ? pregnancyWeekFromDueDate(dueDate, dayDate(selectedDay))
      : dayData.week;
  const week = pregnancyWeek;
  // Filter by plan week so uneven themed weeks (Romans, pregnancy) stay intact.
  const weekDays =
    isPregnancy && dueDate
      ? plan.filter((d) => pregnancyWeekFromDueDate(dueDate, dayDate(d.day)) === pregnancyWeek)
      : plan.filter((d) => d.week === dayData.week);

  const total = dayData.readings.length;
  const doneCount = dayData.readings.filter((r) => isDone(r.id)).length;
  const complete = doneCount === total;
  const nextReading =
    dayData.readings.find((r) => !isDone(r.id)) || dayData.readings[0] || null;

  const date = dayDate(selectedDay);
  const isToday = selectedDay === currentDay;
  const allDone = (d) => d.readings.every((r) => isDone(r.id));

  return (
    <div className="today-view">
      <div className="today-intro"><div><span className="eyebrow">YOUR DAILY MOMENT</span><h2>A moment in the Word.</h2><p>Read slowly. Reflect deeply. Grow every day.</p></div><div className="today-intro-mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M24 13c-5-4-11-4-17-3v25c7-1 12 0 17 4 5-4 10-5 17-4V10c-6-1-12-1-17 3ZM24 13v26M12 17h7M12 23h7M29 17h7M29 23h7"/></svg></div></div>
      {/* Mini week view: the whole week at a glance, tap to move between days. */}
      <div className="week-strip" role="tablist" aria-label={`Week ${week}`}>
        {weekDays.map((d) => {
          const dd = dayDate(d.day);
          return (
            <button
              key={d.day}
              type="button"
              role="tab"
              aria-selected={d.day === selectedDay}
              aria-label={dd.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              tabIndex={d.day === selectedDay ? 0 : -1}
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                const index = weekDays.findIndex(day => day.day === d.day);
                const nextIndex = e.key === 'Home' ? 0 : e.key === 'End' ? weekDays.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + weekDays.length) % weekDays.length;
                setSelectedDay(weekDays[nextIndex].day); setExpandedId(null);
                e.currentTarget.parentElement.querySelectorAll('[role="tab"]')[nextIndex]?.focus();
              }}
              className={[
                'strip-day',
                d.day === selectedDay ? 'selected' : '',
                d.day === currentDay ? 'is-today' : '',
                allDone(d) ? 'complete' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                setSelectedDay(d.day);
                setExpandedId(null);
              }}
            >
              <span className="strip-weekday">
                {dd.toLocaleDateString(undefined, { weekday: 'narrow' })}
              </span>
              <span className="strip-num">{dd.getDate()}</span>
              <span className="strip-dot" />
            </button>
          );
        })}
      </div>

      <div className="streak-row">
        <div className="streak-pill">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2c1.5 3.5-.5 5.5-2 7-1.7 1.7-3 3.4-3 6a5 5 0 0 0 10 0c0-1.6-.6-2.8-1.3-3.8.3 1.3-.2 2.6-1 3-.1-2-1-3.4-2.2-4.4C13.7 8.2 14 5 12 2Z" />
          </svg>
          <span>{streak.current > 0 ? `${streak.current}-day streak` : 'Start your streak'}</span>
        </div>

        {streak.behind > 0 ? (
          <button
            type="button"
            className="streak-pill behind"
            onClick={() => {
              setSelectedDay(streak.firstIncomplete);
              setExpandedId(null);
            }}
          >
            {streak.behind} {streak.behind === 1 ? 'day' : 'days'} behind · Catch up
          </button>
        ) : isPregnancy ? (
          <div className="streak-pill caught-up">
            <span>Day {currentDay} · right on time</span>
          </div>
        ) : (
          <div className="streak-pill caught-up">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
            <span>Caught up</span>
          </div>
        )}
      </div>

      {lastRead && onResumeReading && <button className="resume-shortcut" type="button" onClick={() => onResumeReading({ ...lastRead, fullscreen: true, returnTab: 'today' })}><span className="resume-icon" aria-hidden="true">↗</span><span><small>Pick up where you left off</small><strong>{lastRead.book} {lastRead.chapter}</strong></span><span aria-hidden="true">›</span></button>}
      <div className="today-hero">
        <span className="eyebrow">
          {isToday ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'long' })} · Week {week}
          {dayData.theme ? ` · ${dayData.theme}` : ''}
        </span>
        <h2>{date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</h2>
        <span className="today-dates">
          Day {selectedDay} of {totalDays}
        </span>

        <div className="hero-progress">
          <div className="progress-bar-outer">
            <div
              className="progress-bar-inner"
              style={{ width: `${Math.round((doneCount / (total || 1)) * 100)}%` }}
            />
          </div>
          <span className="hero-progress-label">
            {complete
              ? `All ${total} readings done — nice work`
              : `${doneCount} of ${total} readings · ${dayData.readings.reduce(
                  (n, r) => n + r.chapters.length,
                  0
                )} chapters`}
          </span>
        </div>

        {nextReading && onOpenReading && (
          <button
            type="button"
            className="continue-cta"
            onClick={() => onOpenReading(nextReading)}
          >
            <span className="continue-cta-kicker">
              {complete ? 'Review' : doneCount === 0 ? 'Start reading' : 'Continue'}
            </span>
            <span className="continue-cta-label">{nextReading.label}</span>
            <span className="continue-cta-arrow" aria-hidden="true">
              →
            </span>
          </button>
        )}
      </div>

      <div className="reading-section-head"><h3>Daily readings</h3><span>{doneCount} of {total} complete</span></div>
      <ul className="reading-list card-list">
        {dayData.readings.map((reading) => (
          <ReadingRow
            key={reading.id}
            reading={reading}
            done={isDone(reading.id)}
            onToggle={() => toggle(reading.id)}
            expanded={expandedId === reading.id}
            onExpand={() => setExpandedId(expandedId === reading.id ? null : reading.id)}
            onOpenReading={onOpenReading}
          />
        ))}
      </ul>

      {/* After the day's chapters — quiz, then closing card. */}
      <DayQuiz day={selectedDay} readings={dayData.readings} />

      {isPregnancy ? (
        (() => {
          const onDate = dayDate(selectedDay);
          const pregDay = dueDate ? pregnancyDayFromDueDate(dueDate, onDate) : selectedDay;
          const stage = pregnancyStageForDay(pregnancyWeek, pregDay);
          return (
            <section className="prayer-card preg-stage-card">
              <span className="prayer-label">
                Week {stage.week} · Day {stage.dayInWeek} of 7 · What God is forming
              </span>
              <h3 className="preg-stage-title">{stage.title}</h3>
              <p className="prayer-text">{stage.forming}</p>
              <div className="preg-tip">
                <span className="preg-tip-label">Today’s fact</span>
                <p className="preg-tip-text">{stage.fact}</p>
              </div>
              <div className="preg-tip">
                <span className="preg-tip-label">Today’s tip</span>
                <p className="preg-tip-text">{stage.tip}</p>
              </div>
            </section>
          );
        })()
      ) : (
        (() => {
          const prayer = prayerForDay(selectedDay);
          return (
            <section className="prayer-card">
              <span className="prayer-label">{prayer.label || 'Closing Prayer'}</span>
              <p className="prayer-text">{prayer.text}</p>
              <p className="prayer-author">
                {prayer.cite
                  ? prayer.cite
                  : `${prayer.attributed ? 'attributed to ' : '— '}${prayer.author} · ${prayer.era}`}
              </p>
            </section>
          );
        })()
      )}

      <div className="day-pager">
        <button
          type="button"
          className="pager-btn"
          disabled={selectedDay === 1}
          onClick={() => setSelectedDay(selectedDay - 1)}
        >
          ← Previous day
        </button>
        {!isToday && (
          <button type="button" className="btn-text" onClick={() => setSelectedDay(currentDay)}>
            Jump to today
          </button>
        )}
        <button
          type="button"
          className="pager-btn"
          disabled={selectedDay === totalDays}
          onClick={() => setSelectedDay(selectedDay + 1)}
        >
          Next day →
        </button>
      </div>
    </div>
  );
}
