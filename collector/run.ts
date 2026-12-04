import { kstDate } from '../src/shared/dday';
import type { Scholarship } from '../src/shared/types';
import { dedupeKey } from './normalize';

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

/** 이미 저장된 공고: dedupe_key → 마감일·원문 주소 */
export type Known = Map<string, { deadline: string | null; sourceUrl: string }>;

export type RunDeps = {
  /** 신청 공고가 아니면 null. API 호출 실패는 throw (저장하지 않고 다음 실행에 재시도). */
  extract(r: RawNotice): Promise<Scholarship | null>;
  existingKeys(): Promise<Known>;
  upsert(list: Scholarship[]): Promise<void>;
  logRun(r: RunLog): Promise<void>;
  now?: () => Date;
  /** 한 번 실행에 AI 해석 최대 횟수. 나머지는 다음 실행으로 (첫 실행 폭주 방지) */
  maxExtract?: number;
};

export const DEFAULT_MAX_EXTRACT = 150;

const errText = (e: unknown) => {
  const msg = e instanceof Error ? e.message
    : e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message)
    : String(e);
  return msg.slice(0, 1000);
};

/** 저장된 공고를 건너뛸지: 아직 유효하거나, 같은 글이면 건너뛴다. 마감 지난 자리에 새 회차가 오면 다시 해석. */
function isStillKnown(k: { deadline: string | null; sourceUrl: string } | undefined, r: RawNotice, today: string): boolean {
  if (!k) return false;
  if (!k.deadline || k.deadline >= today) return true;
  const hd = r.hint?.deadline;
  if (hd) return !(hd > k.deadline);
  return r.sourceUrl === k.sourceUrl;
}

/** 출처마다 격리해서 수집. 한 출처·한 공고가 실패해도 나머지는 계속한다. */
export async function run(sources: Source[], deps: RunDeps): Promise<void> {
  const today = kstDate((deps.now ?? (() => new Date()))());
  let budget = deps.maxExtract ?? DEFAULT_MAX_EXTRACT;
  let known: Known;
  try {
    known = await deps.existingKeys();
  } catch (e) {
    for (const s of sources) await deps.logRun({ source: s.name, ok: false, count: 0, error: `기존 목록 읽기 실패: ${errText(e)}` });
    return;
  }

  for (const source of sources) {
    let saved = 0, attempted = 0, deferred = 0;
    const failures: string[] = [];
    try {
      const notices = await source.fetch();
      for (const r of notices) {
        if (r.hint?.deadline && r.hint.deadline < today) continue; // 이미 마감
        const key = dedupeKey(r.title, r.org);
        if (isStillKnown(known.get(key), r, today)) continue;
        if (budget <= 0) { deferred++; continue; }
        budget--; attempted++;
        try {
          const s = await deps.extract(r);
          if (!s) continue; // 신청 공고 아님
          await deps.upsert([{ ...s, dedupeKey: key }]);
          known.set(key, { deadline: s.deadline, sourceUrl: s.sourceUrl });
          saved++;
        } catch (e) {
          failures.push(`${r.title}: ${errText(e)}`);
        }
      }
      const notes: string[] = [];
      if (failures.length) notes.push(`해석 실패 ${failures.length}건 (다음 실행에 재시도) — ${failures.slice(0, 3).join(' / ')}`);
      if (deferred) notes.push(`한도 초과로 ${deferred}건은 다음 실행으로 미룸`);
      const ok = failures.length === 0 || failures.length < attempted;
      await deps.logRun({ source: source.name, ok, count: saved, ...(notes.length ? { error: notes.join(' · ').slice(0, 1000) } : {}) });
    } catch (e) {
      await deps.logRun({ source: source.name, ok: false, count: saved, error: errText(e) });
    }
  }
}
