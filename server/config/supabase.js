import { createClient } from '@supabase/supabase-js';
import config, { isSupabaseConfigured } from './env.js';

let adminClient = null;

export function getAdminSupabaseClient() {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase database configuration is missing. Set SUPABASE_URL and SUPABASE_SECRET_KEY.'
    );
  }

  if (!adminClient) {
    adminClient = createClient(config.supabaseUrl, config.supabaseSecretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return adminClient;
}
