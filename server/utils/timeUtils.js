import { SECONDS_IN_DAY } from '../config/constants.js';

/**
 * Validates an IANA timezone string and returns a safe timezone ('UTC' fallback).
 */
export function resolveTimeZone(tz) {
  if (!tz || typeof tz !== 'string') return 'UTC';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    return 'UTC';
  }
}

/**
 * Extracts local calendar/time parts for a UTC Date in a given IANA timezone.
 */
export function getZonedParts(date, timeZone = 'UTC') {
  const safeTz = resolveTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = Number(part.value);
    }
  }
  return parts;
}

/**
 * Returns YYYY-MM-DD for a Date in the given timezone.
 */
export function getLocalDateString(date = new Date(), timeZone = 'UTC') {
  const { year, month, day } = getZonedParts(date, timeZone);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Shifts a YYYY-MM-DD date string by deltaDays using UTC calendar arithmetic.
 */
export function shiftDateString(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Computes timezone offset in milliseconds at a given instant.
 */
function getTimeZoneOffsetMs(instantMs, timeZone) {
  const parts = getZonedParts(new Date(instantMs), timeZone);
  const zonedAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  return zonedAsUtc - instantMs;
}

/**
 * Converts a local YYYY-MM-DD midnight in `timeZone` to a UTC Date.
 */
export function getZonedMidnightUtc(dateStr, timeZone = 'UTC') {
  const safeTz = resolveTimeZone(timeZone);
  const [y, m, d] = dateStr.split('-').map(Number);
  const naiveUtc = Date.UTC(y, m - 1, d, 0, 0, 0);
  const firstOffset = getTimeZoneOffsetMs(naiveUtc, safeTz);
  const candidate = naiveUtc - firstOffset;
  const refinedOffset = getTimeZoneOffsetMs(candidate, safeTz);
  return new Date(naiveUtc - refinedOffset);
}

/**
 * Returns { start: Date, end: Date, dateStr } for a local calendar day.
 */
export function getDayWindow(dateStr, timeZone = 'UTC') {
  const safeTz = resolveTimeZone(timeZone);
  const targetDate = dateStr || getLocalDateString(new Date(), safeTz);
  const start = getZonedMidnightUtc(targetDate, safeTz);
  const nextDayStr = shiftDateString(targetDate, 1);
  const end = getZonedMidnightUtc(nextDayStr, safeTz);
  return { dateStr: targetDate, start, end };
}

/**
 * Returns weekday label (e.g. 'Mon', 'Tuesday') for a YYYY-MM-DD date string.
 */
export function getWeekdayName(dateStr, style = 'short') {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    weekday: style,
    timeZone: 'UTC',
  }).format(dt);
}

/**
 * Clips an activity interval [actStart, actEnd] to [winStart, winEnd].
 * Returns null if there is no overlap.
 */
export function clipIntervalToWindow(actStart, actEnd, winStart, winEnd) {
  const s = Math.max(new Date(actStart).getTime(), new Date(winStart).getTime());
  const e = Math.min(new Date(actEnd).getTime(), new Date(winEnd).getTime());
  if (e <= s) return null;
  return {
    startMs: s,
    endMs: e,
    durationSeconds: Math.round((e - s) / 1000),
  };
}

/**
 * Merges overlapping [startMs, endMs] intervals so overlapping time is never double-counted.
 */
export function mergeIntervals(intervals) {
  if (!intervals || intervals.length === 0) return [];
  const sorted = [...intervals]
    .filter((i) => i && i.endMs > i.startMs)
    .sort((a, b) => a.startMs - b.startMs);

  if (sorted.length === 0) return [];

  const merged = [{ startMs: sorted[0].startMs, endMs: sorted[0].endMs }];
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.startMs <= prev.endMs) {
      prev.endMs = Math.max(prev.endMs, curr.endMs);
    } else {
      merged.push({ startMs: curr.startMs, endMs: curr.endMs });
    }
  }
  return merged;
}

/**
 * Sums total non-overlapping seconds across an array of { startMs, endMs }.
 */
export function sumMergedSeconds(intervals) {
  const merged = mergeIntervals(intervals);
  const totalMs = merged.reduce((acc, item) => acc + (item.endMs - item.startMs), 0);
  return Math.min(SECONDS_IN_DAY * 366, Math.round(totalMs / 1000));
}

export function secondsToHours(seconds, decimals = 2) {
  return Number((seconds / 3600).toFixed(decimals));
}
