import dotenv from 'dotenv';

dotenv.config();

export const config = {
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseKey: process.env.SUPABASE_ANON_KEY || '',
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10)
  }
};

export function validateConfig(): void {
  if (!config.supabaseUrl) {
    throw new Error('SUPABASE_URL is required in environment variables');
  }
  if (!config.supabaseKey) {
    throw new Error('SUPABASE_ANON_KEY is required in environment variables');
  }
}
