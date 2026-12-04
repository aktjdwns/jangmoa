import { vi } from 'vitest';
import { dedupeKey, merge } from '../collector/normalize';
import { run, type Known, type RawNotice, type Source } from '../collector/run';
import type { Scholarship } from '../src/shared/types';
import { mk } from './helpers/fixtures';

const NOW = new Date('2026-12-04T03:00:00Z'); // KST 12-04

const raw = (title: string, org: string, sourceName = 'B', extra: Partial<RawNotice> = {}): RawNotice => ({
  sourceName, sourceUrl: `https://x/${encodeURIComponent(title)}`, title, org, text: '본문', posterUrl: null, postedAt: null, ...extra,
});

const fakeExtract = async (r: RawNotice): Promise<Scholarship> =>
  mk('', { title: r.title, org: r.org, sourceName: r.sourceName, sourceUrl: r.sourceUrl, deadline: r.hint?.deadline ?? '2026-12-20' });

describe('dedupeKey', () => {
  it('다른 표기의 같은 장학금은 같은 키', () => {
    expect(dedupeKey('2027학년도 광양시 인재육성 장학생 선발', '광양시')).toBe(dedupeKey('광양시 인재육성장학금', '광양시'));
  });
  it('기관 표기가 달라도 같은 지자체면 같은 키 (게시판 "광양시" vs 공공데이터 "(재)광양시인재육성장학재단")', () => {
    expect(dedupeKey('2027학년도 광양시 인재육성 장학생 선발', '광양시')).toBe(dedupeKey('광양시 인재육성장학금', '(재)광양시인재육성장학재단'));
  });
  it('괄호·연도·특수문자 무시', () => {
    expect(dedupeKey('[공지] 2026년 성적우수 장학금 (2학기) 안내', '청주대학교')).toBe(dedupeKey('성적우수장학금', '청주대학교'));
  });
  it('기관이 다르면 다른 키', () => {
    expect(dedupeKey('인재육성 장학금', '광양시')).not.toBe(dedupeKey('인재육성 장학금', '청주시'));
  });
  it('정리하면 제목이 비는 글은 원래 제목으로 키를 만든다', () => {
    const a = dedupeKey('장학생 모집 안내', '광양시');
    const b = dedupeKey('장학금 신청 안내', '광양시');
    expect(a).not.toMatch(/\|$/);
    expect(a).not.toBe(b);
  });
});

describe('merge', () => {
  it('빈 필드는 채우고 firstSeenAt은 더 이른 값', () => {
    const a = mk('a', { amountWon: null, amountText: '', deadline: '2026-12-20', posterUrl: null, docs: [], firstSeenAt: '2026-12-02T00:00:00Z' });
    const b = mk('b', { amountWon: 2000000, amountText: '200만원', deadline: null, posterUrl: 'https://p.png', docs: ['신청서'], firstSeenAt: '2026-12-01T00:00:00Z' });
    const m = merge(a, b);
    expect(m.id).toBe('a');
    expect(m.amountWon).toBe(2000000);
    expect(m.amountText).toBe('200만원');
    expect(m.deadline).toBe('2026-12-20');
    expect(m.posterUrl).toBe('https://p.png');
    expect(m.docs).toEqual(['신청서']);
    expect(m.firstSeenAt).toBe('2026-12-01T00:00:00Z');
  });
});

describe('run', () => {
  const deps = (known: Known = new Map()) => ({
    extract: vi.fn(fakeExtract as (r: RawNotice) => Promise<Scholarship | null>),
    existingKeys: vi.fn(async () => known),
    upsert: vi.fn(async (_l: Scholarship[]) => {}),
    logRun: vi.fn(async (_r: { source: string; ok: boolean; count: number; error?: string }) => {}),
    now: () => NOW,
  });
  const upserted = (d: ReturnType<typeof deps>) => d.upsert.mock.calls.flatMap((c) => c[0]);

  it('출처 하나가 고장 나도 다른 출처는 수집', async () => {
    const A: Source = { name: 'A', fetch: async () => { throw new Error('사이트 구조 변경'); } };
    const B: Source = { name: 'B', fetch: async () => [raw('가 장학금', '재단1'), raw('나 장학금', '재단2')] };
    const d = deps();
    await run([A, B], d);
    expect(upserted(d)).toHaveLength(2);
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'A', ok: false, error: expect.stringContaining('사이트 구조 변경') }));
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 2 }));
    expect(d.logRun).toHaveBeenCalledTimes(2);
  });

  it('이미 저장된 공고는 해석하지 않음', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('광양시 인재육성장학금', '광양시')] };
    const d = deps(new Map([[dedupeKey('2027학년도 광양시 인재육성 장학생 선발', '광양시'), { deadline: '2026-12-20', sourceUrl: 'https://old' }]]));
    await run([B], d);
    expect(d.extract).toHaveBeenCalledTimes(0);
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 0 }));
  });

  it('같은 실행에서 여러 출처에 같은 공고 → 한 번만 해석', async () => {
    const A: Source = { name: 'A', fetch: async () => [raw('2027학년도 광양시 인재육성 장학생 선발', '광양시', 'A')] };
    const B: Source = { name: 'B', fetch: async () => [raw('광양시 인재육성장학금', '(재)광양시인재육성장학재단', 'B')] };
    const d = deps();
    await run([A, B], d);
    expect(d.extract).toHaveBeenCalledTimes(1);
    expect(upserted(d)).toHaveLength(1);
  });

  it('existingKeys 실패 시 모든 출처를 실패로 기록하고 멈춤 (메시지 포함)', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('가', '나')] };
    const d = deps();
    d.existingKeys.mockRejectedValue({ message: 'DB 연결 실패', code: '500' });
    await run([B], d);
    expect(d.extract).not.toHaveBeenCalled();
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: false, error: expect.stringContaining('DB 연결 실패') }));
  });

  it('[#1] 마감이 이미 지난 공고(hint)는 해석하지 않음', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('지난 장학금', '재단', 'B', { hint: { deadline: '2026-11-30' } }), raw('남은 장학금', '재단', 'B', { hint: { deadline: '2026-12-04' } })] };
    const d = deps();
    await run([B], d);
    expect(d.extract).toHaveBeenCalledTimes(1);
    expect(upserted(d).map((s) => s.title)).toEqual(['남은 장학금']);
  });

  it('[#1] 공고마다 바로 저장해서, 중간에 멈춰도 앞의 것은 남는다', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('가 장학금', '재단'), raw('나 장학금', '재단')] };
    const d = deps();
    await run([B], d);
    expect(d.upsert).toHaveBeenCalledTimes(2);
  });

  it('[#1] 한 번 실행에 해석 횟수 상한 — 나머지는 다음 실행으로', async () => {
    const many = Array.from({ length: 5 }, (_, i) => raw(`장학 ${i}호`, `재단${i}`));
    const B: Source = { name: 'B', fetch: async () => many };
    const d = { ...deps(), maxExtract: 3 };
    await run([B], d);
    expect(d.extract).toHaveBeenCalledTimes(3);
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 3, error: expect.stringContaining('2건') }));
  });

  it('[#3] 해석 호출이 실패한 공고는 저장하지 않고(다음 실행에 재시도) 실패로 기록', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('가 장학금', '재단1'), raw('나 장학금', '재단2')] };
    const d = deps();
    d.extract.mockImplementation(async (r) => { if (r.title.startsWith('가')) throw new Error('429 rate limit'); return fakeExtract(r); });
    await run([B], d);
    expect(upserted(d).map((s) => s.title)).toEqual(['나 장학금']);
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 1, error: expect.stringContaining('429') }));
  });

  it('[#3] 전부 해석 실패(키 오류 등)면 출처 실패', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('가 장학금', '재단1')] };
    const d = deps();
    d.extract.mockRejectedValue(new Error('401 invalid x-api-key'));
    await run([B], d);
    expect(d.upsert).not.toHaveBeenCalled();
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: false, error: expect.stringContaining('401') }));
  });

  it('[#4] 같은 키라도 저장된 공고가 마감 지났고 새 공고(마감이 더 늦음)면 다시 해석해 갱신', async () => {
    const key = dedupeKey('광양시 인재육성장학금', '광양시');
    const B: Source = { name: 'B', fetch: async () => [raw('2028학년도 광양시 인재육성 장학생 선발', '광양시', 'B', { hint: { deadline: '2027-12-20' } })] };
    const d = deps(new Map([[key, { deadline: '2026-12-01', sourceUrl: 'https://x/old' }]]));
    await run([B], d);
    expect(d.extract).toHaveBeenCalledTimes(1);
    expect(upserted(d)[0].dedupeKey).toBe(key);
  });

  it('[#4] 마감 지난 같은 글(같은 주소)은 다시 해석하지 않음 (비용 반복 방지)', async () => {
    const r = raw('광양시 인재육성장학금', '광양시');
    const d = deps(new Map([[dedupeKey(r.title, r.org), { deadline: '2026-12-01', sourceUrl: r.sourceUrl }]]));
    await run([{ name: 'B', fetch: async () => [r] }], d);
    expect(d.extract).not.toHaveBeenCalled();
  });

  it('[#8] 해석 결과가 null(신청 공고 아님)이면 저장하지 않음', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('장학생 선정 결과', '재단')] };
    const d = deps();
    d.extract.mockResolvedValue(null);
    await run([B], d);
    expect(d.upsert).not.toHaveBeenCalled();
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 0 }));
  });
});
