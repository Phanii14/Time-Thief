import { HttpError } from '../middleware/errorMiddleware.js';
import { createActivity, findOverlappingActivity } from '../models/activityModel.js';
import {
  createTimerSession,
  getActiveTimerSession,
  listRecentTimerSessions,
  updateTimerSession,
} from '../models/timerModel.js';
import { validateTimerStartPayload } from '../utils/validators.js';

function computeElapsedSeconds(session, nowMs = Date.now()) {
  if (!session) return 0;
  const base = Number(session.accumulated_seconds) || 0;
  if (session.status === 'running' && session.last_resumed_at) {
    const resumedMs = new Date(session.last_resumed_at).getTime();
    const extra = Math.max(0, Math.floor((nowMs - resumedMs) / 1000));
    return base + extra;
  }
  return base;
}

export async function getActiveTimer(req, res, next) {
  try {
    const session = await getActiveTimerSession(req.supabase, req.user.id);
    if (!session) {
      return res.json({ timer: null });
    }
    return res.json({
      timer: {
        ...session,
        elapsed_seconds: computeElapsedSeconds(session),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getRecentTimers(req, res, next) {
  try {
    const sessions = await listRecentTimerSessions(req.supabase, req.user.id, 10);
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

export async function startTimer(req, res, next) {
  try {
    const existing = await getActiveTimerSession(req.supabase, req.user.id);
    if (existing) {
      throw new HttpError(
        409,
        `A timer for "${existing.activity_title}" is already ${existing.status}. Stop or cancel it before starting another.`
      );
    }

    const validated = validateTimerStartPayload(req.body);
    const nowIso = new Date().toISOString();

    const session = await createTimerSession(req.supabase, req.user.id, {
      ...validated,
      started_at: nowIso,
      last_resumed_at: nowIso,
      accumulated_seconds: 0,
      status: 'running',
    });

    res.status(201).json({
      timer: {
        ...session,
        elapsed_seconds: 0,
      },
    });
  } catch (err) {
    // Handle DB unique partial index race condition cleanly
    if (err?.code === '23505') {
      return next(
        new HttpError(409, 'An active timer is already running or paused for your account.')
      );
    }
    return next(err);
  }
}

export async function pauseTimer(req, res, next) {
  try {
    const session = await getActiveTimerSession(req.supabase, req.user.id);
    if (!session) {
      throw new HttpError(404, 'No active timer found.');
    }
    if (session.status !== 'running') {
      throw new HttpError(400, 'Timer is already paused.');
    }

    const nowMs = Date.now();
    const totalSeconds = computeElapsedSeconds(session, nowMs);

    const updated = await updateTimerSession(req.supabase, req.user.id, session.id, {
      accumulated_seconds: totalSeconds,
      last_resumed_at: null,
      status: 'paused',
    });

    res.json({
      timer: {
        ...updated,
        elapsed_seconds: totalSeconds,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function resumeTimer(req, res, next) {
  try {
    const session = await getActiveTimerSession(req.supabase, req.user.id);
    if (!session) {
      throw new HttpError(404, 'No active timer found.');
    }
    if (session.status !== 'paused') {
      throw new HttpError(400, 'Timer is already running.');
    }

    const nowIso = new Date().toISOString();
    const updated = await updateTimerSession(req.supabase, req.user.id, session.id, {
      last_resumed_at: nowIso,
      status: 'running',
    });

    res.json({
      timer: {
        ...updated,
        elapsed_seconds: updated.accumulated_seconds,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function stopTimer(req, res, next) {
  try {
    const session = await getActiveTimerSession(req.supabase, req.user.id);
    if (!session) {
      throw new HttpError(404, 'No active timer found.');
    }

    const now = new Date();
    const rawElapsed = computeElapsedSeconds(session, now.getTime());
    const durationSeconds = Math.max(1, Math.min(86400, rawElapsed));
    const endTime = now;
    let startTime = new Date(endTime.getTime() - durationSeconds * 1000);

    // Prevent accidental overlap with an existing manual activity when auto-saving
    const overlapping = await findOverlappingActivity(
      req.supabase,
      req.user.id,
      startTime.toISOString(),
      endTime.toISOString()
    );

    let savedActivity = null;
    let overlapWarning = null;

    if (overlapping) {
      // Try adjusting startTime right after the overlapping activity if it ends before endTime
      const overlapEnd = new Date(overlapping.end_time);
      if (overlapEnd < endTime) {
        startTime = overlapEnd;
        const adjustedSec = Math.max(
          1,
          Math.round((endTime.getTime() - startTime.getTime()) / 1000)
        );
        savedActivity = await createActivity(req.supabase, req.user.id, {
          title: session.activity_title,
          category: session.category,
          activity_type: session.activity_type,
          description: 'Recorded via Live Timer (trimmed to avoid overlap)',
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          duration_seconds: adjustedSec,
        });
        overlapWarning = `Trimmed start time to avoid overlapping "${overlapping.title}".`;
      } else {
        overlapWarning = `Timer stopped, but could not auto-save activity because "${overlapping.title}" already covers this time range.`;
      }
    } else {
      savedActivity = await createActivity(req.supabase, req.user.id, {
        title: session.activity_title,
        category: session.category,
        activity_type: session.activity_type,
        description: 'Recorded via Live Timer',
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        duration_seconds: durationSeconds,
      });
    }

    const completedSession = await updateTimerSession(req.supabase, req.user.id, session.id, {
      accumulated_seconds: durationSeconds,
      ended_at: endTime.toISOString(),
      last_resumed_at: null,
      status: 'completed',
    });

    res.json({
      timer: completedSession,
      activity: savedActivity,
      warning: overlapWarning,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelTimer(req, res, next) {
  try {
    const session = await getActiveTimerSession(req.supabase, req.user.id);
    if (!session) {
      throw new HttpError(404, 'No active timer found.');
    }

    const cancelled = await updateTimerSession(req.supabase, req.user.id, session.id, {
      ended_at: new Date().toISOString(),
      last_resumed_at: null,
      status: 'cancelled',
    });

    res.json({ timer: cancelled, message: 'Timer cancelled without saving.' });
  } catch (err) {
    next(err);
  }
}
