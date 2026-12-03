import { supabase } from './supabase';
import { DEFAULT_WEIGHTS } from '../shared/scoring';
import { rowToScholarship, scholarshipToRow } from '../shared/rows';
import type { Profile, Scholarship, Weights } from '../shared/types';

export { rowToScholarship, scholarshipToRow };

async function userId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function fetchScholarships(): Promise<Scholarship[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('scholarships').select('*');
  if (error) throw error;
  return (data ?? []).map(rowToScholarship);
}

/** 마지막으로 성공한 수집 시각 */
export async function fetchLastRun(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase
    .from('collect_runs')
    .select('finished_at')
    .eq('ok', true)
    .order('finished_at', { ascending: false })
    .limit(1);
  return (data?.[0]?.finished_at as string | undefined) ?? null;
}

export const EMPTY_PROFILE: Profile = {
  school: '', major: '', year: null, gpa: null, incomeBracket: null,
  homeAddress: null, familyAddress: null, fieldTags: ['미디어', '영상', '언론', '방송'], mutedTags: [],
};

export async function getProfile(): Promise<Profile | null> {
  const uid = await userId();
  if (!supabase || !uid) return null;
  const { data } = await supabase.from('profiles').select('data').eq('user_id', uid).maybeSingle();
  return data ? { ...EMPTY_PROFILE, ...(data.data as Profile) } : null;
}

export async function saveProfile(p: Profile): Promise<void> {
  const uid = await userId();
  if (!supabase || !uid) throw new Error('로그인이 필요해요');
  const { error } = await supabase.from('profiles').upsert({ user_id: uid, data: p });
  if (error) throw error;
}

export async function getWeights(): Promise<Weights> {
  const uid = await userId();
  if (!supabase || !uid) return { ...DEFAULT_WEIGHTS };
  const { data } = await supabase.from('weights').select('data').eq('user_id', uid).maybeSingle();
  return data ? { ...DEFAULT_WEIGHTS, ...(data.data as Weights) } : { ...DEFAULT_WEIGHTS };
}

export async function saveWeights(w: Weights): Promise<void> {
  const uid = await userId();
  if (!supabase || !uid) throw new Error('로그인이 필요해요');
  const { error } = await supabase.from('weights').upsert({ user_id: uid, data: w });
  if (error) throw error;
}

export async function getLikes(): Promise<Set<string>> {
  const uid = await userId();
  if (!supabase || !uid) return new Set();
  const { data } = await supabase.from('likes').select('scholarship_id').eq('user_id', uid);
  return new Set((data ?? []).map((r) => r.scholarship_id as string));
}

/** 찜 토글. 결과 상태(찜됨 true)를 돌려준다. */
export async function toggleLike(id: string): Promise<boolean> {
  const uid = await userId();
  if (!supabase || !uid) throw new Error('로그인이 필요해요');
  const { data } = await supabase.from('likes').select('scholarship_id').eq('user_id', uid).eq('scholarship_id', id);
  if (data && data.length) {
    await supabase.from('likes').delete().eq('user_id', uid).eq('scholarship_id', id);
    return false;
  }
  const { error } = await supabase.from('likes').insert({ user_id: uid, scholarship_id: id });
  if (error) throw error;
  return true;
}

export async function addFeedback(id: string, kind: 'up' | 'down', reason?: string): Promise<void> {
  const uid = await userId();
  if (!supabase || !uid) throw new Error('로그인이 필요해요');
  const { error } = await supabase.from('feedback').insert({ user_id: uid, scholarship_id: id, kind, reason: reason ?? null });
  if (error) throw error;
}

export async function countFeedback(): Promise<number> {
  const uid = await userId();
  if (!supabase || !uid) return 0;
  const { count } = await supabase.from('feedback').select('id', { count: 'exact', head: true }).eq('user_id', uid);
  return count ?? 0;
}
