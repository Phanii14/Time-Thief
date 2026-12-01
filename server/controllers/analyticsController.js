import { listActivities } from '../models/activityModel.js';
import { getProfile } from '../models/profileModel.js';
import { getActiveTimerSession } from '../models/timerModel.js';
import {
  compute24HourBreakdown,
  computeDaySummary,
  computeRangeAnalytics,
  computeTimeThiefReport,
} from '../services/analyticsService.js';
import {
  getDayWindow,
  getLocalDateString,
  resolveTimeZone,
  shiftDateString,
} from '../utils/timeUtils.js';
import { HttpError } from '../middleware/errorMiddleware.js';

async function loadUserContext(req) {
  const profile = await getProfile(req.supabase, req.user.id);
  const timeZone = resolveTimeZone(
    req.query.timezone || profile?.timezone || req.user.timezone || 'UTC'
  );
  const dailyTargetHours = Number(profile?.daily_target_hours || 8);
  return { profile, timeZone, dailyTargetHours };
}

export async function getDashboardData(req, res, next) {
  try {
    const { timeZone, dailyTargetHours } = await loadUserContext(req);
    const todayStr = getLocalDateString(new Date(), timeZone);
    const todayWindow = getDayWindow(todayStr, timeZone);
    const weekStartStr = shiftDateString(todayStr, -6);
    const weekStartWin = getDayWindow(weekStartStr, timeZone);

    const [activities, activeTimer] = await Promise.all([
      listActivities(req.supabase, req.user.id, {
        start: weekStartWin.start.toISOString(),
        end: todayWindow.end.toISOString(),
        limit: 1000,
      }),
      getActiveTimerSession(req.supabase, req.user.id),
    ]);

    const todaySummary = computeDaySummary(activities, todayWindow, dailyTargetHours, timeZone);
    const weeklyOverview = computeRangeAnalytics(activities, weekStartStr, todayStr, timeZone);
    const recentActivities = activities.slice(0, 6);

    let timerWithElapsed = null;
    if (activeTimer) {
      const extra =
        activeTimer.status === 'running' && activeTimer.last_resumed_at
          ? Math.max(
              0,
              Math.floor((Date.now() - new Date(activeTimer.last_resumed_at).getTime()) / 1000)
            )
          : 0;
      timerWithElapsed = {
        ...activeTimer,
        elapsed_seconds: (activeTimer.accumulated_seconds || 0) + extra,
      };
    }

    res.json({
      today: todaySummary,
      weeklySeries: weeklyOverview.dailySeries,
      recentActivities,
      activeTimer: timerWithElapsed,
    });
  } catch (err) {
    next(err);
  }
}

export async function get24HourBreakdown(req, res, next) {
  try {
    const { timeZone } = await loadUserContext(req);
    const dateStr = req.query.date || getLocalDateString(new Date(), timeZone);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new HttpError(400, 'date query parameter must use YYYY-MM-DD format.');
    }

    const dayWindow = getDayWindow(dateStr, timeZone);
    const activities = await listActivities(req.supabase, req.user.id, {
      start: dayWindow.start.toISOString(),
      end: dayWindow.end.toISOString(),
      limit: 500,
    });

    const result = compute24HourBreakdown(activities, dayWindow, timeZone);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getTimeAnalytics(req, res, next) {
  try {
    const { timeZone } = await loadUserContext(req);
    const todayStr = getLocalDateString(new Date(), timeZone);
    const range = req.query.range || '7d';

    let startDateStr = todayStr;
    let endDateStr = todayStr;

    if (range === 'today') {
      startDateStr = todayStr;
      endDateStr = todayStr;
    } else if (range === '7d') {
      startDateStr = shiftDateString(todayStr, -6);
      endDateStr = todayStr;
    } else if (range === '30d') {
      startDateStr = shiftDateString(todayStr, -29);
      endDateStr = todayStr;
    } else if (range === 'custom') {
      if (!req.query.startDate || !req.query.endDate) {
        throw new HttpError(400, 'Custom range requires startDate and endDate (YYYY-MM-DD).');
      }
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(req.query.startDate) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(req.query.endDate)
      ) {
        throw new HttpError(400, 'startDate and endDate must use YYYY-MM-DD format.');
      }
      if (req.query.startDate > req.query.endDate) {
        throw new HttpError(400, 'startDate cannot be after endDate.');
      }
      startDateStr = req.query.startDate;
      endDateStr = req.query.endDate;
    } else {
      throw new HttpError(400, 'range must be one of: today, 7d, 30d, custom.');
    }

    const wasteCategories = req.query.wasteCategories
      ? String(req.query.wasteCategories)
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : ['Social Media', 'Entertainment'];

    const startWin = getDayWindow(startDateStr, timeZone);
    const endWin = getDayWindow(endDateStr, timeZone);

    const activities = await listActivities(req.supabase, req.user.id, {
      start: startWin.start.toISOString(),
      end: endWin.end.toISOString(),
      limit: 2000,
    });

    const analytics = computeRangeAnalytics(
      activities,
      startDateStr,
      endDateStr,
      timeZone,
      wasteCategories
    );

    res.json({ range, analytics });
  } catch (err) {
    next(err);
  }
}

export async function getTimeThiefInsights(req, res, next) {
  try {
    const { timeZone } = await loadUserContext(req);
    const todayStr = getLocalDateString(new Date(), timeZone);
    const twoWeeksAgoStr = shiftDateString(todayStr, -13);
    const startWin = getDayWindow(twoWeeksAgoStr, timeZone);
    const endWin = getDayWindow(todayStr, timeZone);

    const activities = await listActivities(req.supabase, req.user.id, {
      start: startWin.start.toISOString(),
      end: endWin.end.toISOString(),
      limit: 2000,
    });

    const report = computeTimeThiefReport(activities, new Date(), timeZone);
    res.json(report);
  } catch (err) {
    next(err);
  }
}
