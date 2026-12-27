import { useCallback, useMemo } from 'react';
import { DAYS_PER_WEEK, getPlanMeta } from '../data/plans';
import { useData } from '../context/DataProvider';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Derives the current day/week and date helpers from the plan start date and
 * the active plan’s length.
 *
 * @param {number} [totalDaysOverride] — use the built plan’s length (needed for
 *   pregnancy, which shrinks to days left until the due date).
 */
export function usePlanStart(totalDaysOverride) {
  const { startDate, setStartDate, planId, dueDate } = useData();
  const totalDays =
    totalDaysOverride ?? getPlanMeta(planId, { dueDate }).days;

  const start = useMemo(() => new Date(`${startDate}T00:00:00`), [startDate]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const elapsedDays = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / MS_PER_DAY);
  const currentDay = Math.min(Math.max(elapsedDays + 1, 1), Math.max(1, totalDays));
  const currentWeek = Math.ceil(currentDay / DAYS_PER_WEEK);

  const dayDate = useCallback(
    (day) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + day - 1),
    [start]
  );

  const weekDateRange = useCallback(
    (week) => {
      // Pregnancy weeks use absolute pregnancy week numbers; fall back to
      // sequential week index for the year plan.
      const first = new Date(start.getFullYear(), start.getMonth(), start.getDate() + (week - 1) * DAYS_PER_WEEK);
      const last = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 6);
      const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return `${fmt(first)} – ${fmt(last)}`;
    },
    [start]
  );

  return {
    startDate,
    setStartDate,
    planId,
    totalDays,
    currentDay,
    currentWeek,
    dayDate,
    weekDateRange,
  };
}
