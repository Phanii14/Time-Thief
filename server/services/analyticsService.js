import {
  CATEGORIES,
  SECONDS_IN_DAY,
  UNPRODUCTIVE_CATEGORIES,
} from '../config/constants.js';
import {
  clipIntervalToWindow,
  getDayWindow,
  getLocalDateString,
  getWeekdayName,
  getZonedParts,
  mergeIntervals,
  resolveTimeZone,
  secondsToHours,
  shiftDateString,
  sumMergedSeconds,
} from '../utils/timeUtils.js';

/**
 * Resolves any overlapping clipped intervals sequentially so no second is counted twice.
 */
export function resolveNonOverlappingSegments(clippedItems) {
  const sorted = [...clippedItems].sort((a, b) => a.startMs - b.startMs);
  const resolved = [];
  let cursor = -Infinity;

  for (const item of sorted) {
    const startMs = Math.max(item.startMs, cursor);
    if (item.endMs > startMs) {
      resolved.push({
        ...item,
        startMs,
        durationSeconds: Math.round((item.endMs - startMs) / 1000),
      });
      cursor = item.endMs;
    }
  }
  return resolved;
}

/**
 * Computes Today's Dashboard Summary from actual database activities.
 */
export function computeDaySummary(activities, dayWindow, dailyTargetHours = 8, timeZone = 'UTC') {
  const dayLengthSeconds = Math.round(
    (dayWindow.end.getTime() - dayWindow.start.getTime()) / 1000
  );

  const clipped = [];
  for (const act of activities) {
    const c = clipIntervalToWindow(
      act.start_time,
      act.end_time,
      dayWindow.start,
      dayWindow.end
    );
    if (c && c.durationSeconds > 0) {
      clipped.push({
        ...act,
        startMs: c.startMs,
        endMs: c.endMs,
        durationSeconds: c.durationSeconds,
      });
    }
  }

  const nonOverlapping = resolveNonOverlappingSegments(clipped);
  const totalTrackedSeconds = Math.min(
    dayLengthSeconds,
    nonOverlapping.reduce((sum, item) => sum + item.durationSeconds, 0)
  );

  const productiveIntervals = nonOverlapping.filter((a) => a.activity_type === 'productive');
  const personalIntervals = nonOverlapping.filter((a) => a.activity_type === 'personal');
  const leisureIntervals = nonOverlapping.filter((a) => a.activity_type === 'leisure');
  const unproductiveIntervals = nonOverlapping.filter(
    (a) => a.activity_type === 'leisure' || UNPRODUCTIVE_CATEGORIES.has(a.category)
  );

  const productiveSeconds = sumMergedSeconds(productiveIntervals);
  const personalSeconds = sumMergedSeconds(personalIntervals);
  const leisureSeconds = sumMergedSeconds(leisureIntervals);
  const personalAndLeisureSeconds = sumMergedSeconds([
    ...personalIntervals,
    ...leisureIntervals,
  ]);
  const unproductiveSeconds = sumMergedSeconds(unproductiveIntervals);
  const unallocatedSeconds = Math.max(0, dayLengthSeconds - totalTrackedSeconds);

  const productivityPercentage =
    totalTrackedSeconds > 0
      ? Math.round((productiveSeconds / totalTrackedSeconds) * 100)
      : 0;

  const targetSeconds = Number(dailyTargetHours || 8) * 3600;
  const targetCompletionPercentage =
    targetSeconds > 0 ? Math.min(100, Math.round((productiveSeconds / targetSeconds) * 100)) : 0;

  // Category distribution across non-overlapping segments
  const categoryTotals = {};
  for (const seg of nonOverlapping) {
    categoryTotals[seg.category] = (categoryTotals[seg.category] || 0) + seg.durationSeconds;
  }

  const categoryDistribution = Object.entries(categoryTotals)
    .map(([category, seconds]) => ({
      category,
      seconds,
      hours: secondsToHours(seconds),
      percentage:
        totalTrackedSeconds > 0 ? Math.round((seconds / totalTrackedSeconds) * 100) : 0,
    }))
    .sort((a, b) => b.seconds - a.seconds);

  const winStartMs = dayWindow.start.getTime();
  const timeline = nonOverlapping.map((seg) => {
    const startOffsetMinutes = Math.max(0, Math.round((seg.startMs - winStartMs) / 60000));
    const endOffsetMinutes = Math.min(1440, Math.round((seg.endMs - winStartMs) / 60000));
    const startParts = getZonedParts(new Date(seg.startMs), timeZone);
    const endParts = getZonedParts(new Date(seg.endMs), timeZone);
    return {
      id: seg.id,
      title: seg.title,
      category: seg.category,
      activity_type: seg.activity_type,
      description: seg.description || '',
      start_time: new Date(seg.startMs).toISOString(),
      end_time: new Date(seg.endMs).toISOString(),
      duration_seconds: seg.durationSeconds,
      startOffsetMinutes,
      endOffsetMinutes,
      startLabel: `${String(startParts.hour).padStart(2, '0')}:${String(startParts.minute).padStart(2, '0')}`,
      endLabel: `${String(endParts.hour).padStart(2, '0')}:${String(endParts.minute).padStart(2, '0')}`,
    };
  });

  return {
    date: dayWindow.dateStr,
    timezone: resolveTimeZone(timeZone),
    dailyTargetHours: Number(dailyTargetHours || 8),
    totalTrackedSeconds,
    totalTrackedHours: secondsToHours(totalTrackedSeconds),
    productiveSeconds,
    productiveHours: secondsToHours(productiveSeconds),
    unproductiveSeconds,
    unproductiveHours: secondsToHours(unproductiveSeconds),
    personalSeconds,
    leisureSeconds,
    personalAndLeisureSeconds,
    personalAndLeisureHours: secondsToHours(personalAndLeisureSeconds),
    unallocatedSeconds,
    unallocatedHours: secondsToHours(unallocatedSeconds),
    productivityPercentage,
    targetCompletionPercentage,
    categoryDistribution,
    timeline,
  };
}

/**
 * Maps an activity category into the 6 tracked 24-hour breakdown buckets.
 */
function mapCategoryTo24hBucket(category) {
  if (category === 'Sleep') return 'Sleep';
  if (category === 'Studying' || category === 'Work') return 'Studying & Work';
  if (category === 'Exercise') return 'Exercise';
  if (category === 'Entertainment') return 'Entertainment';
  if (category === 'Social Media') return 'Social Media';
  return 'Other Activities';
}

/**
 * Builds the 24-Hour Breakdown donut data + continuous 24-hour timeline (including untracked gaps).
 * Reconciles strictly to 24 hours without double-counting overlaps.
 */
export function compute24HourBreakdown(activities, dayWindow, timeZone = 'UTC') {
  const winStartMs = dayWindow.start.getTime();
  const winEndMs = dayWindow.end.getTime();
  const totalDaySeconds = Math.round((winEndMs - winStartMs) / 1000) || SECONDS_IN_DAY;

  const clipped = [];
  for (const act of activities) {
    const c = clipIntervalToWindow(act.start_time, act.end_time, winStartMs, winEndMs);
    if (c && c.durationSeconds > 0) {
      clipped.push({
        id: act.id,
        title: act.title,
        category: act.category,
        activity_type: act.activity_type,
        startMs: c.startMs,
        endMs: c.endMs,
        durationSeconds: c.durationSeconds,
      });
    }
  }

  const segments = resolveNonOverlappingSegments(clipped);

  const buckets = {
    Sleep: 0,
    'Studying & Work': 0,
    Exercise: 0,
    Entertainment: 0,
    'Social Media': 0,
    'Other Activities': 0,
  };

  for (const seg of segments) {
    const bucket = mapCategoryTo24hBucket(seg.category);
    buckets[bucket] += seg.durationSeconds;
  }

  const trackedSeconds = Object.values(buckets).reduce((a, b) => a + b, 0);
  const untrackedSeconds = Math.max(0, totalDaySeconds - trackedSeconds);

  const breakdown = [
    { name: 'Sleep', seconds: buckets.Sleep, hours: secondsToHours(buckets.Sleep), color: '#6366f1' },
    {
      name: 'Studying & Work',
      seconds: buckets['Studying & Work'],
      hours: secondsToHours(buckets['Studying & Work']),
      color: '#8b5cf6',
    },
    { name: 'Exercise', seconds: buckets.Exercise, hours: secondsToHours(buckets.Exercise), color: '#10b981' },
    {
      name: 'Entertainment',
      seconds: buckets.Entertainment,
      hours: secondsToHours(buckets.Entertainment),
      color: '#f59e0b',
    },
    {
      name: 'Social Media',
      seconds: buckets['Social Media'],
      hours: secondsToHours(buckets['Social Media']),
      color: '#f43f5e',
    },
    {
      name: 'Other Activities',
      seconds: buckets['Other Activities'],
      hours: secondsToHours(buckets['Other Activities']),
      color: '#38bdf8',
    },
    {
      name: 'Untracked Time',
      seconds: untrackedSeconds,
      hours: secondsToHours(untrackedSeconds),
      color: '#334155',
    },
  ].map((item) => ({
    ...item,
    percentage: Number(((item.seconds / totalDaySeconds) * 100).toFixed(1)),
  }));

  // Build continuous 24-hour blocks (tracked + untracked gaps)
  const timelineBlocks = [];
  let cursor = winStartMs;

  const formatHm = (ms) => {
    const parts = getZonedParts(new Date(ms), timeZone);
    return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
  };

  for (const seg of segments) {
    if (seg.startMs > cursor) {
      const gapSec = Math.round((seg.startMs - cursor) / 1000);
      timelineBlocks.push({
        type: 'untracked',
        title: 'Untracked Time',
        category: 'Untracked',
        bucket: 'Untracked Time',
        startMs: cursor,
        endMs: seg.startMs,
        startLabel: formatHm(cursor),
        endLabel: formatHm(seg.startMs),
        startPercent: Number((((cursor - winStartMs) / (winEndMs - winStartMs)) * 100).toFixed(2)),
        widthPercent: Number((((seg.startMs - cursor) / (winEndMs - winStartMs)) * 100).toFixed(2)),
        durationSeconds: gapSec,
      });
    }
    timelineBlocks.push({
      type: 'tracked',
      id: seg.id,
      title: seg.title,
      category: seg.category,
      activity_type: seg.activity_type,
      bucket: mapCategoryTo24hBucket(seg.category),
      startMs: seg.startMs,
      endMs: seg.endMs,
      startLabel: formatHm(seg.startMs),
      endLabel: formatHm(seg.endMs),
      startPercent: Number((((seg.startMs - winStartMs) / (winEndMs - winStartMs)) * 100).toFixed(2)),
      widthPercent: Number((((seg.endMs - seg.startMs) / (winEndMs - winStartMs)) * 100).toFixed(2)),
      durationSeconds: seg.durationSeconds,
    });
    cursor = seg.endMs;
  }

  if (cursor < winEndMs) {
    const tailSec = Math.round((winEndMs - cursor) / 1000);
    timelineBlocks.push({
      type: 'untracked',
      title: 'Untracked Time',
      category: 'Untracked',
      bucket: 'Untracked Time',
      startMs: cursor,
      endMs: winEndMs,
      startLabel: formatHm(cursor),
      endLabel: '24:00',
      startPercent: Number((((cursor - winStartMs) / (winEndMs - winStartMs)) * 100).toFixed(2)),
      widthPercent: Number((((winEndMs - cursor) / (winEndMs - winStartMs)) * 100).toFixed(2)),
      durationSeconds: tailSec,
    });
  }

  return {
    date: dayWindow.dateStr,
    totalReconciledHours: secondsToHours(trackedSeconds + untrackedSeconds, 2),
    trackedHours: secondsToHours(trackedSeconds, 2),
    untrackedHours: secondsToHours(untrackedSeconds, 2),
    breakdown,
    timelineBlocks,
  };
}

/**
 * Computes multi-day analytics for Today, Last 7 days, Last 30 days, or a Custom date range.
 */
export function computeRangeAnalytics(
  activities,
  startDateStr,
  endDateStr,
  timeZone = 'UTC',
  wasteCategories = ['Social Media', 'Entertainment']
) {
  const safeTz = resolveTimeZone(timeZone);
  const dailySeries = [];
  const categorySeconds = {};
  for (const cat of CATEGORIES) {
    categorySeconds[cat] = 0;
  }

  let totalTrackedSeconds = 0;
  let totalProductiveSeconds = 0;
  let totalPersonalSeconds = 0;
  let totalLeisureSeconds = 0;
  let totalWasteSeconds = 0;

  let current = startDateStr;
  let guard = 0;
  while (current <= endDateStr && guard < 366) {
    const win = getDayWindow(current, safeTz);
    const summary = computeDaySummary(activities, win, 8, safeTz);

    let dayWasteSec = 0;
    for (const item of summary.categoryDistribution) {
      categorySeconds[item.category] = (categorySeconds[item.category] || 0) + item.seconds;
      if (wasteCategories.includes(item.category)) {
        dayWasteSec += item.seconds;
      }
    }

    totalTrackedSeconds += summary.totalTrackedSeconds;
    totalProductiveSeconds += summary.productiveSeconds;
    totalPersonalSeconds += summary.personalSeconds;
    totalLeisureSeconds += summary.leisureSeconds;
    totalWasteSeconds += dayWasteSec;

    dailySeries.push({
      date: current,
      weekday: getWeekdayName(current, 'short'),
      label: `${getWeekdayName(current, 'short')} ${current.slice(5)}`,
      totalHours: summary.totalTrackedHours,
      productiveHours: summary.productiveHours,
      personalHours: secondsToHours(summary.personalSeconds),
      leisureHours: secondsToHours(summary.leisureSeconds),
      unproductiveHours: summary.unproductiveHours,
      wasteHours: secondsToHours(dayWasteSec),
      untrackedHours: summary.unallocatedHours,
      productivityPercentage: summary.productivityPercentage,
    });

    current = shiftDateString(current, 1);
    guard += 1;
  }

  const dayCount = Math.max(1, dailySeries.length);
  const categoryBreakdown = Object.entries(categorySeconds)
    .filter(([, sec]) => sec > 0)
    .map(([category, seconds]) => ({
      category,
      seconds,
      hours: secondsToHours(seconds),
      percentage:
        totalTrackedSeconds > 0 ? Math.round((seconds / totalTrackedSeconds) * 100) : 0,
    }))
    .sort((a, b) => b.seconds - a.seconds);

  const mostUsedCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

  return {
    startDate: startDateStr,
    endDate: endDateStr,
    dayCount,
    totalTrackedSeconds,
    totalTrackedHours: secondsToHours(totalTrackedSeconds),
    averageDailyTrackedHours: secondsToHours(Math.round(totalTrackedSeconds / dayCount)),
    productiveHours: secondsToHours(totalProductiveSeconds),
    personalHours: secondsToHours(totalPersonalSeconds),
    leisureHours: secondsToHours(totalLeisureSeconds),
    wasteHours: secondsToHours(totalWasteSeconds),
    wasteCategories,
    mostUsedCategory,
    productivityPercentage:
      totalTrackedSeconds > 0
        ? Math.round((totalProductiveSeconds / totalTrackedSeconds) * 100)
        : 0,
    categoryBreakdown,
    dailySeries,
  };
}

/**
 * Signature feature: The Time Thief Detector.
 * Generates genuine, data-driven weekly insights strictly from recorded DB activities.
 */
export function computeTimeThiefReport(activities, now = new Date(), timeZone = 'UTC') {
  const safeTz = resolveTimeZone(timeZone);
  const todayStr = getLocalDateString(now, safeTz);

  const thisWeekStart = shiftDateString(todayStr, -6);
  const prevWeekStart = shiftDateString(todayStr, -13);
  const prevWeekEnd = shiftDateString(todayStr, -7);

  const thisWeek = computeRangeAnalytics(activities, thisWeekStart, todayStr, safeTz);
  const prevWeek = computeRangeAnalytics(activities, prevWeekStart, prevWeekEnd, safeTz);

  const thisCatMap = Object.fromEntries(
    thisWeek.categoryBreakdown.map((c) => [c.category, c.seconds])
  );
  const prevCatMap = Object.fromEntries(
    prevWeek.categoryBreakdown.map((c) => [c.category, c.seconds])
  );

  const insights = [];
  const hasThisWeekData = thisWeek.totalTrackedSeconds > 0;

  // 1. Social Media time this week
  const socialSec = thisCatMap['Social Media'] || 0;
  const prevSocialSec = prevCatMap['Social Media'] || 0;
  if (socialSec > 0) {
    const hrs = secondsToHours(socialSec, 1);
    let detail = `You spent ${hrs} hour${hrs === 1 ? '' : 's'} on Social Media this week.`;
    if (prevSocialSec > 0) {
      const diffHrs = secondsToHours(Math.abs(socialSec - prevSocialSec), 1);
      if (socialSec > prevSocialSec) {
        detail += ` That is ${diffHrs}h more than last week.`;
      } else if (socialSec < prevSocialSec) {
        detail += ` That is ${diffHrs}h less than last week — nice restraint!`;
      }
    }
    insights.push({
      id: 'social-media-weekly',
      severity: socialSec >= 7 * 3600 ? 'high' : 'medium',
      title: 'Social Media Time Leak',
      message: detail,
      metricHours: hrs,
    });
  }

  // 2. Entertainment week-over-week comparison
  const entSec = thisCatMap['Entertainment'] || 0;
  const prevEntSec = prevCatMap['Entertainment'] || 0;
  if (entSec > 0 && prevEntSec > 0 && entSec !== prevEntSec) {
    const diffHrs = secondsToHours(Math.abs(entSec - prevEntSec), 1);
    const direction = entSec > prevEntSec ? 'more' : 'less';
    insights.push({
      id: 'entertainment-wow',
      severity: entSec > prevEntSec ? 'medium' : 'positive',
      title: 'Entertainment Shift',
      message: `You spent ${diffHrs} hour${diffHrs === 1 ? '' : 's'} ${direction} on Entertainment compared with last week.`,
      metricHours: secondsToHours(entSec, 1),
    });
  } else if (entSec > 0) {
    const hrs = secondsToHours(entSec, 1);
    insights.push({
      id: 'entertainment-total',
      severity: 'info',
      title: 'Entertainment Usage',
      message: `You logged ${hrs} hour${hrs === 1 ? '' : 's'} on Entertainment in the past 7 days.`,
      metricHours: hrs,
    });
  }

  // 3. Studying / Work trend
  for (const focusCat of ['Studying', 'Work']) {
    const cur = thisCatMap[focusCat] || 0;
    const prev = prevCatMap[focusCat] || 0;
    if (prev > 0 && cur !== prev) {
      const pctChange = Math.round(((cur - prev) / prev) * 100);
      if (Math.abs(pctChange) >= 5) {
        const verb = pctChange > 0 ? 'increased' : 'decreased';
        insights.push({
          id: `${focusCat.toLowerCase()}-trend`,
          severity: pctChange > 0 ? 'positive' : 'medium',
          title: `${focusCat} Trend`,
          message: `Your ${focusCat.toLowerCase()} time ${verb} by ${Math.abs(pctChange)}% this week (${secondsToHours(cur, 1)}h vs ${secondsToHours(prev, 1)}h last week).`,
          metricHours: secondsToHours(cur, 1),
        });
      }
    }
  }

  // 4. Most productive day of the last 7 days
  const daysWithProductivity = thisWeek.dailySeries.filter((d) => d.productiveHours > 0);
  if (daysWithProductivity.length > 0) {
    const bestDay = [...daysWithProductivity].sort(
      (a, b) => b.productiveHours - a.productiveHours
    )[0];
    const fullWeekday = getWeekdayName(bestDay.date, 'long');
    insights.push({
      id: 'most-productive-day',
      severity: 'positive',
      title: 'Peak Productivity Day',
      message: `Your most productive day this week was ${fullWeekday} with ${bestDay.productiveHours}h of productive activity.`,
      metricHours: bestDay.productiveHours,
    });
  }

  // 5. Average daily untracked time (only shown when user has tracked at least some time this week)
  if (hasThisWeekData) {
    const avgUntracked = Number((24 - thisWeek.averageDailyTrackedHours).toFixed(1));
    insights.push({
      id: 'untracked-average',
      severity: avgUntracked > 14 ? 'medium' : 'info',
      title: 'Untracked Time Footprint',
      message: `You spent an average of ${avgUntracked} hours daily on untracked time this week.`,
      metricHours: avgUntracked,
    });
  }

  // 6. Peak distraction hour window (Social Media + Entertainment in last 7 days)
  const weekWindowStart = getDayWindow(thisWeekStart, safeTz).start.getTime();
  const weekWindowEnd = getDayWindow(todayStr, safeTz).end.getTime();
  const hourBuckets = new Array(24).fill(0);

  for (const act of activities) {
    if (!UNPRODUCTIVE_CATEGORIES.has(act.category) && act.activity_type !== 'leisure') {
      continue;
    }
    const c = clipIntervalToWindow(act.start_time, act.end_time, weekWindowStart, weekWindowEnd);
    if (!c) continue;
    let cursor = c.startMs;
    while (cursor < c.endMs) {
      const hour = getZonedParts(new Date(cursor), safeTz).hour;
      const stepEnd = Math.min(c.endMs, cursor + 3600000);
      hourBuckets[hour] += Math.round((stepEnd - cursor) / 60000);
      cursor = stepEnd;
    }
  }

  const maxMinutes = Math.max(...hourBuckets);
  if (maxMinutes > 0) {
    const peakHour = hourBuckets.indexOf(maxMinutes);
    const nextHour = (peakHour + 1) % 24;
    const pad = (h) => `${String(h).padStart(2, '0')}:00`;
    insights.push({
      id: 'peak-distraction-hour',
      severity: 'medium',
      title: 'Peak Time-Thief Window',
      message: `Most of your leisure and distraction time occurred between ${pad(peakHour)} and ${pad(nextHour)} (${maxMinutes} mins recorded).`,
      metricHours: Number((maxMinutes / 60).toFixed(1)),
    });
  }

  // Category comparison for chart
  const comparisonCategories = ['Studying', 'Work', 'Exercise', 'Social Media', 'Entertainment', 'Sleep'];
  const weeklyComparison = comparisonCategories.map((cat) => ({
    category: cat,
    thisWeekHours: secondsToHours(thisCatMap[cat] || 0),
    lastWeekHours: secondsToHours(prevCatMap[cat] || 0),
  }));

  return {
    period: {
      thisWeekStart,
      thisWeekEnd: todayStr,
      prevWeekStart,
      prevWeekEnd,
    },
    hasEnoughData: hasThisWeekData,
    summary: {
      thisWeekHours: thisWeek.totalTrackedHours,
      lastWeekHours: prevWeek.totalTrackedHours,
      productiveHours: thisWeek.productiveHours,
      leisureAndUnproductiveHours: secondsToHours(
        (thisCatMap['Social Media'] || 0) + (thisCatMap['Entertainment'] || 0)
      ),
      averageDailyUntrackedHours: hasThisWeekData
        ? Number((24 - thisWeek.averageDailyTrackedHours).toFixed(1))
        : 24,
    },
    insights,
    weeklyComparison,
    dailyTrend: thisWeek.dailySeries,
  };
}
