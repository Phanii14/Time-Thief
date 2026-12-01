import { getProfile, upsertProfile } from '../models/profileModel.js';
import { validateProfilePayload } from '../utils/validators.js';

export async function fetchProfile(req, res, next) {
  try {
    let profile = await getProfile(req.supabase, req.user.id);
    if (!profile) {
      profile = await upsertProfile(req.supabase, req.user.id, {
        full_name: req.user.full_name || '',
        timezone: req.user.timezone || 'UTC',
      });
    }

    res.json({
      profile: {
        ...profile,
        email: req.user.email,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const validated = validateProfilePayload(req.body);
    const updated = await upsertProfile(req.supabase, req.user.id, validated);
    res.json({
      profile: {
        ...updated,
        email: req.user.email,
      },
    });
  } catch (err) {
    next(err);
  }
}
