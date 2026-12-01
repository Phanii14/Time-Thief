import dotenv from 'dotenv';

dotenv.config();

const rawSupabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const rawSecretKey = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();
const rawAuthJwtSecret = (process.env.AUTH_JWT_SECRET || '').trim();

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  supabaseUrl: rawSupabaseUrl,
  supabaseSecretKey: rawSecretKey,
  authJwtSecret: rawAuthJwtSecret,
};

export function isSupabaseConfigured() {
  return Boolean(
    config.supabaseUrl &&
      config.supabaseSecretKey &&
      !config.supabaseUrl.includes('your-project-id') &&
      !config.supabaseSecretKey.includes('your_key_here') &&
      !config.supabaseSecretKey.includes('your-supabase-secret-key')
  );
}

export function isAuthConfigured() {
  return config.authJwtSecret.length >= 32;
}

export default config;
