import type { Scholarship } from '../src/shared/types';
import { dedupeKey, merge } from './normalize';

export type RawNotice = {
  sourceName: string;
  sourceUrl: string;
  title: string;
  org: string;
  text: string;
  posterUrl: string | null;
  postedAt: string | null;
  hint?: Partial<Scholarship>;
};

export interface Source {
  name: string;
  fetch(): Promise<RawNotice[]>;
}

export type RunLog = { source: string; ok: boolean; count: number; error?: string };

export type RunDeps = {
  extract(r: RawNotice): Promise<Scholarship>;
  existingKeys(): Promise<Set<string>>;
  upsert(list: Scholarship[]): Promise<void>;
  logRun(r: RunLog): Promise<void>;
};

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 1000);

/** 출처마다 격리해서 수집. 한 출처가 실패해도 나머지는 계속한다. */
export async function run(sources: Source[], deps: RunDeps): Promise<void> {
  let known: Set<string>;
  try {
    known = await deps.existingKeys();
  } catch (e) {
    for (const s of sources) await deps.logRun({ source: s.name, ok: false, count: 0, error: `기존 목록 읽기 실패: ${errText(e)}` });
    return;
  }

  for (const source of sources) {
    try {
      const notices = await source.fetch();
      const fresh = new Map<string, Scholarship>();
      for (const r of notices) {
        const key = dedupeKey(r.title, r.org);
        if (known.has(key)) continue;
        const s = { ...(await deps.extract(r)), dedupeKey: key };
        const prev = fresh.get(key);
        fresh.set(key, prev ? merge(prev, s) : s);
      }
      const list = [...fresh.values()];
      if (list.length) await deps.upsert(list);
      for (const k of fresh.keys()) known.add(k);
      await deps.logRun({ source: source.name, ok: true, count: list.length });
    } catch (e) {
      await deps.logRun({ source: source.name, ok: false, count: 0, error: errText(e) });
    }
  }
}
