import {
  clipIntervalToWindow,
  getDayWindow,
  getLocalDateString,
  resolveTimeZone,
  secondsToHours,
  shiftDateString,
  sumMergedSeconds,
} from '../utils/timeUtils.js';

/**
 * Computes category tracked seconds within a [startDateStr, endDateStr] inclusive local range.
 */
function getCategorySecondsInRange(activities, category, startDateStr, endDateStr, timeZone) {
  const startWin = getDayWindow(startDateStr, timeZone);
  const endWin = getDayWindow(endDateStr, timeZone);

  const intervals = [];
  for (const act of activities) {
    if (act.category !== category) continue;
    const c = clipIntervalToWindow(act.start_time, act.end_time, startWin.start, endWin.end);
    if (c) intervals.push(c);
  }
  return sumMergedSeconds(intervals);
}

/**
 * Computes any tracked seconds (across all categories) in a single day to distinguish
 * an inactive day from a day where a limit goal was genuinely respected.
 */
function hasTrackedActivityOnDay(activities, dateStr, timeZone) {
  const win = getDayWindow(dateStr, timeZone);
  for (const act of activities) {
    if (clipIntervalToWindow(act.start_time, act.end_time, win.start, win.end)) {
      return true;
    }
  }
  return false;
}

/**
 * Enriches user goals with live progress, completion percentage, and daily/weekly streaks
 * strictly from recorded activities in PostgreSQL.
 */
export function enrichGoalsWithProgress(goals, activities, now = new Date(), timeZone = 'UTC') {
  const safeTz = resolveTimeZone(timeZone);
  const todayStr = getLocalDateString(now, safeTz);

  return goals.map((goal) => {
    const isLimit = goal.goal_type === 'limit';
    const targetSec = goal.target_duration_seconds;

    if (goal.frequency === 'daily') {
      const currentSec = getCategorySecondsInRange(
        activities,
        goal.category,
        todayStr,
        todayStr,
        safeTz
      );

      const rawPct = targetSec > 0 ? Math.round((currentSec / targetSec) * 100) : 0;
      const progressPercentage = isLimit ? rawPct : Math.min(100, rawPct);
      const isMetToday = isLimit
        ? currentSec <= targetSec && hasTrackedActivityOnDay(activities, todayStr, safeTz)
        : currentSec >= targetSec;

      // Calculate daily streak ending today (or yesterday if today isn't over yet)
      let streak = 0;
      let cursor = isMetToday ? todayStr : shiftDateString(todayStr, -1);

      for (let i = 0; i < 60; i += 1) {
        const daySec = getCategorySecondsInRange(
          activities,
          goal.category,
          cursor,
          cursor,
          safeTz
        );
        const dayMet = isLimit
          ? daySec <= targetSec && hasTrackedActivityOnDay(activities, cursor, safeTz)
          : daySec >= targetSec;

        if (!dayMet) break;
        streak += 1;
        cursor = shiftDateString(cursor, -1);
      }

      return {
        ...goal,
        current_seconds: currentSec,
        current_hours: secondsToHours(currentSec),
        target_hours: secondsToHours(targetSec),
        progress_percentage: progressPercentage,
        is_completed: isMetToday,
        is_exceeded: isLimit && currentSec > targetSec,
        streak,
        streak_unit: 'days',
      };
    }

    // Weekly goal: rolling 7-day calendar week ending today or Monday-Sunday
    // Let's use current 7-day window [today-6 .. today] for consistent weekly rolling check
    const weekStart = shiftDateString(todayStr, -6);
    const currentSec = getCategorySecondsInRange(
      activities,
      goal.category,
      weekStart,
      todayStr,
      safeTz
    );

    const rawPct = targetSec > 0 ? Math.round((currentSec / targetSec) * 100) : 0;
    const progressPercentage = isLimit ? rawPct : Math.min(100, rawPct);
    const isMetThisWeek = isLimit
      ? currentSec <= targetSec &&
        activities.some((a) =>
          Boolean(
            clipIntervalToWindow(
              a.start_time,
              a.end_time,
              getDayWindow(weekStart, safeTz).start,
              getDayWindow(todayStr, safeTz).end
            )
          )
        )
      : currentSec >= targetSec;

    let streak = 0;
    for (let w = 0; w < 12; w += 1) {
      const wEnd = shiftDateString(todayStr, -w * 7);
      const wStart = shiftDateString(wEnd, -6);
      const wSec = getCategorySecondsInRange(activities, goal.category, wStart, wEnd, safeTz);
      const wStartWin = getDayWindow(wStart, safeTz).start;
      const wEndWin = getDayWindow(wEnd, safeTz).end;
      const hasAny = activities.some((a) =>
        Boolean(clipIntervalToWindow(a.start_time, a.end_time, wStartWin, wEndWin))
      );

      const met = isLimit ? wSec <= targetSec && hasAny : wSec >= targetSec;
      if (!met) {
        if (w === 0) continue; // Current week still in progress
        break;
      }
      streak += 1;
    }

    return {
      ...goal,
      current_seconds: currentSec,
      current_hours: secondsToHours(currentSec),
      target_hours: secondsToHours(targetSec),
      progress_percentage: progressPercentage,
      is_completed: isMetThisWeek,
      is_exceeded: isLimit && currentSec > targetSec,
      streak,
      streak_unit: 'weeks',
    };
  });
}
