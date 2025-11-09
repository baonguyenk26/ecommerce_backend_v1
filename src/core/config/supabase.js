// src/core/config/supabase.js
import { createClient } from '@supabase/supabase-js';
import { config } from './env.js';
import { logger } from './logger.js';

let supabase;

export const connectSupabase = async () => {
  try {
    supabase = createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY);

    // Test the connection (optional)
    const { data, error } = await supabase.from('users').select('id').limit(1);

    if (error) {
      throw new Error(`Supabase connection test failed: ${error.message}`);
    }

    logger.info('✅ Connected to Supabase');
  } catch (error) {
    logger.error('❌ Failed to connect to Supabase:', error);
    process.exit(1);
  }
};

export const getSupabase = () => {
  if (!supabase) {
    throw new Error('Supabase client not initialized. Call connectSupabase() first.');
  }
  return supabase;
};
