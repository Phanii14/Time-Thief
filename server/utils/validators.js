import {
  ACTIVITY_TYPES,
  CATEGORIES,
  CATEGORY_DEFAULT_TYPE,
  GOAL_FREQUENCIES,
  GOAL_TYPES,
} from '../config/constants.js';
import { HttpError } from '../middleware/errorMiddleware.js';
import { resolveTimeZone } from './timeUtils.js';

export function validateActivityPayload(body, { partial = false } = {}) {
  const result = {};

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 120) {
      throw new HttpError(400, 'Activity title is required and must be 1-120 characters.');
    }
    result.title = title;
  }

  if (!partial || body.category !== undefined) {
    if (!CATEGORIES.includes(body.category)) {
      throw new HttpError(
        400,
        `Invalid category. Must be one of: ${CATEGORIES.join(', ')}.`
      );
    }
    result.category = body.category;
  }

  if (body.activity_type !== undefined) {
    if (!ACTIVITY_TYPES.includes(body.activity_type)) {
      throw new HttpError(
        400,
        `Invalid activity_type. Must be one of: ${ACTIVITY_TYPES.join(', ')}.`
      );
    }
    result.activity_type = body.activity_type;
  } else if (!partial) {
    result.activity_type = CATEGORY_DEFAULT_TYPE[result.category] || 'personal';
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 500) {
      throw new HttpError(400, 'Description must be a string up to 500 characters.');
    }
    result.description = body.description.trim();
  } else if (!partial) {
    result.description = '';
  }

  if (!partial || body.start_time !== undefined || body.end_time !== undefined) {
    if (!body.start_time || !body.end_time) {
      throw new HttpError(400, 'Both start_time and end_time are required.');
    }
    const start = new Date(body.start_time);
    const end = new Date(body.end_time);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new HttpError(400, 'start_time and end_time must be valid ISO date strings.');
    }
    if (end <= start) {
      throw new HttpError(400, 'end_time must be after start_time.');
    }
    const durationSeconds = Math.round((end.getTime() - start.getTime()) / 1000);
    if (durationSeconds <= 0) {
      throw new HttpError(400, 'Activity duration must be at least 1 second.');
    }
    if (durationSeconds > 86400) {
      throw new HttpError(400, 'A single activity entry cannot exceed 24 hours.');
    }
    result.start_time = start.toISOString();
    result.end_time = end.toISOString();
    result.duration_seconds = durationSeconds;
  }

  return result;
}

export function validateTimerStartPayload(body) {
  const activityTitle =
    typeof body.activity_title === 'string' ? body.activity_title.trim() : '';
  if (!activityTitle || activityTitle.length > 120) {
    throw new HttpError(400, 'Timer activity_title is required (1-120 characters).');
  }

  if (!CATEGORIES.includes(body.category)) {
    throw new HttpError(
      400,
      `Invalid category. Must be one of: ${CATEGORIES.join(', ')}.`
    );
  }

  const activityType =
    body.activity_type || CATEGORY_DEFAULT_TYPE[body.category] || 'productive';
  if (!ACTIVITY_TYPES.includes(activityType)) {
    throw new HttpError(
      400,
      `Invalid activity_type. Must be one of: ${ACTIVITY_TYPES.join(', ')}.`
    );
  }

  return {
    activity_title: activityTitle,
    category: body.category,
    activity_type: activityType,
  };
}

export function validateGoalPayload(body, { partial = false } = {}) {
  const result = {};

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 120) {
      throw new HttpError(400, 'Goal title is required and must be 1-120 characters.');
    }
    result.title = title;
  }

  if (!partial || body.category !== undefined) {
    if (!CATEGORIES.includes(body.category)) {
      throw new HttpError(
        400,
        `Invalid category. Must be one of: ${CATEGORIES.join(', ')}.`
      );
    }
    result.category = body.category;
  }

  if (body.goal_type !== undefined) {
    if (!GOAL_TYPES.includes(body.goal_type)) {
      throw new HttpError(400, `Invalid goal_type. Must be one of: ${GOAL_TYPES.join(', ')}.`);
    }
    result.goal_type = body.goal_type;
  } else if (!partial) {
    result.goal_type = 'target';
  }

  if (!partial || body.frequency !== undefined) {
    if (!GOAL_FREQUENCIES.includes(body.frequency)) {
      throw new HttpError(
        400,
        `Invalid frequency. Must be one of: ${GOAL_FREQUENCIES.join(', ')}.`
      );
    }
    result.frequency = body.frequency;
  }

  if (!partial || body.target_duration_seconds !== undefined) {
    const seconds = Number(body.target_duration_seconds);
    if (!Number.isInteger(seconds) || seconds <= 0 || seconds > 604800) {
      throw new HttpError(
        400,
        'target_duration_seconds must be a positive integer up to 604800 (7 days).'
      );
    }
    result.target_duration_seconds = seconds;
  }

  return result;
}

export function validateProfilePayload(body) {
  const result = {};

  if (body.full_name !== undefined) {
    if (typeof body.full_name !== 'string' || body.full_name.trim().length > 100) {
      throw new HttpError(400, 'full_name must be a string up to 100 characters.');
    }
    result.full_name = body.full_name.trim();
  }

  if (body.timezone !== undefined) {
    const resolved = resolveTimeZone(body.timezone);
    if (resolved !== body.timezone && body.timezone !== 'UTC') {
      throw new HttpError(400, 'Invalid IANA timezone identifier.');
    }
    result.timezone = resolved;
  }

  if (body.daily_target_hours !== undefined) {
    const hours = Number(body.daily_target_hours);
    if (Number.isNaN(hours) || hours <= 0 || hours > 24) {
      throw new HttpError(400, 'daily_target_hours must be between 0.5 and 24.');
    }
    result.daily_target_hours = Number(hours.toFixed(2));
  }

  if (body.theme_preference !== undefined) {
    if (!['dark', 'midnight', 'violet'].includes(body.theme_preference)) {
      throw new HttpError(400, 'theme_preference must be dark, midnight, or violet.');
    }
    result.theme_preference = body.theme_preference;
  }

  if (Object.keys(result).length === 0) {
    throw new HttpError(400, 'No valid profile fields provided to update.');
  }

  return result;
}
