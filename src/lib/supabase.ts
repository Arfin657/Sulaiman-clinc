/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const getSupabaseUrl = (): string => {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  if (url && !url.startsWith('postgresql://') && !url.startsWith('postgres://') && url !== 'YOUR_SUPABASE_URL') {
    return url;
  }
  return '';
};

const getSupabaseKey = (): string => {
  const candidates = [
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
  ];
  for (const val of candidates) {
    if (val && !val.startsWith('postgresql://') && !val.startsWith('postgres://') && val !== 'YOUR_SUPABASE_ANON_KEY') {
      return val;
    }
  }
  return '';
};

const supabaseUrl = getSupabaseUrl();
const supabaseKey = getSupabaseKey();

let client: SupabaseClient | null = null;

try {
  if (supabaseUrl && supabaseUrl !== 'YOUR_SUPABASE_URL' && supabaseKey && supabaseKey !== 'YOUR_SUPABASE_ANON_KEY') {
    client = createClient(supabaseUrl, supabaseKey);
  }
} catch (error) {
  console.warn('Failed to initialize Supabase client. Check your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.', error);
}

export const supabase = client;
