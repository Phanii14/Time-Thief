import { jwtVerify } from 'jose';
import config, { isAuthConfigured, isSupabaseConfigured } from '../config/env.js';
import { getAdminSupabaseClient } from '../config/supabase.js';

const TOKEN_ISSUER = 'timethief';
const TOKEN_AUDIENCE = 'timethief-client';

export async function verifyAppToken(token, { secret = config.authJwtSecret } = {}) {
  if (secret.length < 32) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });

    if (!payload.sub || typeof payload.email !== 'string') return null;

    return {
      id: payload.sub,
      email: payload.email,
      full_name: typeof payload.full_name === 'string' ? payload.full_name : '',
      timezone: typeof payload.timezone === 'string' ? payload.timezone : 'UTC',
    };
  } catch {
    return null;
  }
}

export function createAuthMiddleware({
  verifyToken = verifyAppToken,
  buildClient = getAdminSupabaseClient,
  checkConfigured = () => isAuthConfigured() && isSupabaseConfigured(),
} = {}) {
  return async function requireAuth(req, res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'Authentication required. Missing Bearer access token.',
        });
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        return res.status(401).json({
          error: 'Authentication required. Empty access token.',
        });
      }

      if (!checkConfigured()) {
        return res.status(503).json({
          error:
            'Backend configuration is missing. Set SUPABASE_URL, SUPABASE_SECRET_KEY, and AUTH_JWT_SECRET.',
        });
      }

      const user = await verifyToken(token);
      if (!user || !user.id) {
        return res.status(401).json({
          error: 'Invalid or expired session token. Please sign in again.',
        });
      }

      req.user = {
        id: user.id,
        email: user.email || '',
        full_name: user.full_name || '',
        timezone: user.timezone || 'UTC',
      };
      req.accessToken = token;
      req.supabase = buildClient(token);

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export const requireAuth = createAuthMiddleware();
