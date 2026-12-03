import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** 설정(.env.local)이 없으면 null. 사이트는 빈 상태로 동작한다. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;
