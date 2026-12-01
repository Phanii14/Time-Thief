import { HttpError } from '../middleware/errorMiddleware.js';
import {
  createActivity,
  deleteActivity,
  findOverlappingActivity,
  getActivityById,
  listActivities,
  updateActivity,
} from '../models/activityModel.js';
import { validateActivityPayload } from '../utils/validators.js';

export async function getActivities(req, res, next) {
  try {
    const { start, end, category, limit } = req.query;
    const parsedLimit = Math.min(500, Math.max(1, Number(limit) || 100));
    const activities = await listActivities(req.supabase, req.user.id, {
      start,
      end,
      category,
      limit: parsedLimit,
    });
    res.json({ activities });
  } catch (err) {
    next(err);
  }
}

export async function addActivity(req, res, next) {
  try {
    const validated = validateActivityPayload(req.body, { partial: false });

    const overlapping = await findOverlappingActivity(
      req.supabase,
      req.user.id,
      validated.start_time,
      validated.end_time
    );

    if (overlapping) {
      throw new HttpError(
        409,
        `Time slot overlaps with existing activity "${overlapping.title}" (${overlapping.category}). Please adjust the start or end time.`
      );
    }

    const activity = await createActivity(req.supabase, req.user.id, validated);
    res.status(201).json({ activity });
  } catch (err) {
    next(err);
  }
}

export async function editActivity(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await getActivityById(req.supabase, req.user.id, id);
    if (!existing) {
      throw new HttpError(404, 'Activity not found.');
    }

    const mergedBody = {
      title: req.body.title ?? existing.title,
      category: req.body.category ?? existing.category,
      activity_type: req.body.activity_type ?? existing.activity_type,
      description: req.body.description ?? existing.description,
      start_time: req.body.start_time ?? existing.start_time,
      end_time: req.body.end_time ?? existing.end_time,
    };

    const validated = validateActivityPayload(mergedBody, { partial: false });

    const overlapping = await findOverlappingActivity(
      req.supabase,
      req.user.id,
      validated.start_time,
      validated.end_time,
      id
    );

    if (overlapping) {
      throw new HttpError(
        409,
        `Updated time slot overlaps with "${overlapping.title}" (${overlapping.category}).`
      );
    }

    const activity = await updateActivity(req.supabase, req.user.id, id, validated);
    res.json({ activity });
  } catch (err) {
    next(err);
  }
}

export async function removeActivity(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await deleteActivity(req.supabase, req.user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Activity not found.');
    }
    res.json({ message: 'Activity deleted successfully.', id: deleted.id });
  } catch (err) {
    next(err);
  }
}
