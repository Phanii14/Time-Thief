import app from './app.js';
import config, { isSupabaseConfigured } from './config/env.js';

app.listen(config.port, () => {
  console.log(`TimeThief Express API running on http://localhost:${config.port}`);
  if (!isSupabaseConfigured()) {
    console.warn(
      'WARNING: SUPABASE_URL or SUPABASE_SECRET_KEY is not configured. Add your Supabase database credentials to server/.env.'
    );
  }
  if (!config.authJwtSecret || config.authJwtSecret.length < 32) {
    console.warn('WARNING: Set AUTH_JWT_SECRET to a random secret at least 32 characters long.');
  }
});
