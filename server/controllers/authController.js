import { getAdminSupabaseClient } from '../config/supabase.js';
import { isAuthConfigured, isSupabaseConfigured } from '../config/env.js';
import { HttpError } from '../middleware/errorMiddleware.js';
import { getProfile, upsertProfile } from '../models/profileModel.js';
import { createAuthSession, hashPassword, verifyPassword } from '../services/authService.js';
import { resolveTimeZone } from '../utils/timeUtils.js';

function requireAuthConfiguration() {
  if (!isSupabaseConfigured() || !isAuthConfigured()) {
    throw new HttpError(
      503,
      'Backend configuration is missing. Set SUPABASE_URL, SUPABASE_SECRET_KEY, and AUTH_JWT_SECRET.'
    );
  }
}

function validateEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  return email;
}

function validatePassword(value, { isRegistration = false } = {}) {
  if (typeof value !== 'string' || value.length > 128 || !value.length) {
    throw new HttpError(400, 'Password is required and must be at most 128 characters.');
  }
  if (isRegistration && value.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters.');
  }
  return value;
}

function toClientUser(user, profile = {}) {
  return {
    id: user.id,
    email: user.email,
    user_metadata: {
      full_name: profile.full_name || '',
      timezone: profile.timezone || 'UTC',
    },
  };
}

export async function register(req, res, next) {
  try {
    requireAuthConfiguration();

    const email = validateEmail(req.body?.email);
    const password = validatePassword(req.body?.password, { isRegistration: true });
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    if (!fullName || fullName.length > 100) {
      throw new HttpError(400, 'Full name is required and must be at most 100 characters.');
    }

    const timezone = resolveTimeZone(req.body?.timezone);
    const supabase = getAdminSupabaseClient();
    const { data: existingUser, error: lookupError } = await supabase
      .from('app_users')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existingUser) throw new HttpError(409, 'An account with this email already exists.');

    const passwordHash = await hashPassword(password);
    const { data: user, error: insertError } = await supabase
      .from('app_users')
      .insert({ email, password_hash: passwordHash })
      .select('id, email')
      .single();
    if (insertError) {
      if (insertError.code === '23505') {
        throw new HttpError(409, 'An account with this email already exists.');
      }
      throw insertError;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .upsert({ id: user.id, full_name: fullName, timezone }, { onConflict: 'id' })
      .select('*')
      .single();
    if (profileError) {
      const { error: rollbackError } = await supabase
        .from('app_users')
        .delete()
        .eq('id', user.id);
      if (rollbackError) {
        throw new AggregateError(
          [profileError, rollbackError],
          'Account profile setup failed and the new account could not be rolled back.'
        );
      }
      throw profileError;
    }

    const clientUser = toClientUser(user, profile);
    const session = await createAuthSession({
      ...user,
      full_name: profile.full_name,
      timezone: profile.timezone,
    });
    res.status(201).json({ user: clientUser, session });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    requireAuthConfiguration();

    const email = validateEmail(req.body?.email);
    const password = validatePassword(req.body?.password);
    const supabase = getAdminSupabaseClient();
    const { data: user, error } = await supabase
      .from('app_users')
      .select('id, email, password_hash')
      .eq('email', email)
      .maybeSingle();
    if (error) throw error;

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throw new HttpError(401, 'Invalid email or password.');
    }

    let profile = await getProfile(supabase, user.id);
    if (!profile) {
      profile = await upsertProfile(supabase, user.id, {});
    }

    const clientUser = toClientUser(user, profile);
    const session = await createAuthSession({
      ...user,
      full_name: profile.full_name,
      timezone: profile.timezone,
    });
    res.json({ user: clientUser, session });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const profile = await getProfile(req.supabase, req.user.id);
    res.json({ user: toClientUser(req.user, profile || {}) });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const password = validatePassword(req.body?.password, { isRegistration: true });
    const passwordHash = await hashPassword(password);
    const { data, error } = await req.supabase
      .from('app_users')
      .update({ password_hash: passwordHash })
      .eq('id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new HttpError(404, 'User account not found.');
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}
