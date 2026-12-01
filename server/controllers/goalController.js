import { HttpError } from '../middleware/errorMiddleware.js';
import { listActivities } from '../models/activityModel.js';
import {
  createGoal,
  deleteGoal,
  getGoalById,
  listGoals,
  updateGoal,
} from '../models/goalModel.js';
import { getProfile } from '../models/profileModel.js';
import { enrichGoalsWithProgress } from '../services/goalService.js';
import { getDayWindow, getLocalDateString, resolveTimeZone, shiftDateString } from '../utils/timeUtils.js';
import { validateGoalPayload } from '../utils/validators.js';

export async function getGoals(req, res, next) {
  try {
    const [goals, profile] = await Promise.all([
      listGoals(req.supabase, req.user.id),
      getProfile(req.supabase, req.user.id),
    ]);

    const tz = resolveTimeZone(req.query.timezone || profile?.timezone || req.user.timezone);
    const todayStr = getLocalDateString(new Date(), tz);
    const lookbackStart = getDayWindow(shiftDateString(todayStr, -90), tz).start.toISOString();

    const activities = await listActivities(req.supabase, req.user.id, {
      start: lookbackStart,
      limit: 1000,
    });

    const enriched = enrichGoalsWithProgress(goals, activities, new Date(), tz);
    res.json({ goals: enriched });
  } catch (err) {
    next(err);
  }
}

export async function addGoal(req, res, next) {
  try {
    const validated = validateGoalPayload(req.body, { partial: false });
    const created = await createGoal(req.supabase, req.user.id, validated);
    res.status(201).json({ goal: created });
  } catch (err) {
    next(err);
  }
}

export async function editGoal(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await getGoalById(req.supabase, req.user.id, id);
    if (!existing) {
      throw new HttpError(404, 'Goal not found.');
    }

    const validated = validateGoalPayload(req.body, { partial: true });
    if (Object.keys(validated).length === 0) {
      throw new HttpError(400, 'No valid goal fields provided to update.');
    }

    const updated = await updateGoal(req.supabase, req.user.id, id, validated);
    res.json({ goal: updated });
  } catch (err) {
    next(err);
  }
}

export async function removeGoal(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await deleteGoal(req.supabase, req.user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Goal not found.');
    }
    res.json({ message: 'Goal deleted successfully.', id: deleted.id });
  } catch (err) {
    next(err);
  }
}
