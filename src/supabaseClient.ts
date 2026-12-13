import { createClient } from '@supabase/supabase-js';
import { fetchWithTimeout } from './supabaseFetch';

const supabaseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || 'https://placeholder.supabase.co';
const supabaseAnonKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || 'placeholder-anon-key';

export const isSupabaseConfigured = Boolean(
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL && import.meta.env?.VITE_SUPABASE_ANON_KEY
);

if (!isSupabaseConfigured) {
  console.warn("FrontierRadar: Running in local offline mode (missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY).");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: (input, init) => fetchWithTimeout(input, init) },
});

