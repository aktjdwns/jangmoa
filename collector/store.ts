import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { scholarshipToRow } from '../src/shared/rows';
import type { Scholarship } from '../src/shared/types';
import type { Known, RunLog } from './run';

/** 수집기 전용: service role 키로 쓰기 (GitHub Secrets에서만 사용) */
export function makeStore(url: string, serviceRoleKey: string) {
  const db: SupabaseClient = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  const startedAt = new Date().toISOString();

  return {
    async existingKeys(): Promise<Known> {
      const keys: Known = new Map();
      const page = 1000;
      for (let from = 0; ; from += page) {
        const { data, error } = await db.from('scholarships').select('dedupe_key, deadline, source_url').range(from, from + page - 1);
        if (error) throw error;
        for (const r of data ?? []) keys.set(r.dedupe_key as string, { deadline: (r.deadline as string | null) ?? null, sourceUrl: (r.source_url as string) ?? '' });
        if (!data || data.length < page) break;
      }
      return keys;
    },
    async upsert(list: Scholarship[]): Promise<void> {
      const rows = list.map((s) => scholarshipToRow({ ...s, id: '' }));
      // 같은 키면 제자리 갱신 (마감 지난 공고 자리에 다음 회차가 오는 경우). id는 그대로 유지돼 찜도 유지.
      const { error } = await db.from('scholarships').upsert(rows, { onConflict: 'dedupe_key', ignoreDuplicates: false });
      if (error) throw error;
    },
    async logRun(r: RunLog): Promise<void> {
      const { error } = await db.from('collect_runs').insert({
        source: r.source, ok: r.ok, count: r.count, error: r.error ?? null,
        started_at: startedAt, finished_at: new Date().toISOString(),
      });
      if (error) console.error('collect_runs 기록 실패', error.message);
    },
  };
}
