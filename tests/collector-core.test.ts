import { vi } from 'vitest';
import { dedupeKey, merge } from '../collector/normalize';
import { run, type RawNotice, type Source } from '../collector/run';
import type { Scholarship } from '../src/shared/types';
import { mk } from './helpers/fixtures';

const raw = (title: string, org: string, sourceName = 'B'): RawNotice => ({
  sourceName, sourceUrl: `https://x/${encodeURIComponent(title)}`, title, org, text: '본문', posterUrl: null, postedAt: null,
});

const fakeExtract = async (r: RawNotice): Promise<Scholarship> =>
  mk('', { title: r.title, org: r.org, dedupeKey: dedupeKey(r.title, r.org), sourceName: r.sourceName, sourceUrl: r.sourceUrl });

describe('dedupeKey', () => {
  it('다른 표기의 같은 장학금은 같은 키', () => {
    expect(dedupeKey('2027학년도 광양시 인재육성 장학생 선발', '광양시')).toBe(dedupeKey('광양시 인재육성장학금', '광양시'));
  });
  it('괄호·연도·특수문자 무시', () => {
    expect(dedupeKey('[공지] 2026년 성적우수 장학금 (2학기) 안내', '청주대학교')).toBe(dedupeKey('성적우수장학금', '청주대학교'));
  });
  it('기관이 다르면 다른 키', () => {
    expect(dedupeKey('인재육성 장학금', '광양시')).not.toBe(dedupeKey('인재육성 장학금', '청주시'));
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
  const deps = () => ({
    extract: vi.fn(fakeExtract),
    existingKeys: vi.fn(async () => new Set<string>()),
    upsert: vi.fn(async (_l: Scholarship[]) => {}),
    logRun: vi.fn(async (_r: { source: string; ok: boolean; count: number; error?: string }) => {}),
  });

  it('출처 하나가 고장 나도 다른 출처는 수집', async () => {
    const A: Source = { name: 'A', fetch: async () => { throw new Error('사이트 구조 변경'); } };
    const B: Source = { name: 'B', fetch: async () => [raw('가 장학금', '재단1'), raw('나 장학금', '재단2')] };
    const d = deps();
    await run([A, B], d);
    const upserted = d.upsert.mock.calls.flatMap((c) => c[0]);
    expect(upserted).toHaveLength(2);
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'A', ok: false, error: expect.stringContaining('사이트 구조 변경') }));
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 2 }));
    expect(d.logRun).toHaveBeenCalledTimes(2);
  });

  it('이미 저장된 공고는 해석하지 않음', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('광양시 인재육성장학금', '광양시')] };
    const d = deps();
    d.existingKeys.mockResolvedValue(new Set([dedupeKey('2027학년도 광양시 인재육성 장학생 선발', '광양시')]));
    await run([B], d);
    expect(d.extract).toHaveBeenCalledTimes(0);
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: true, count: 0 }));
  });

  it('같은 실행에서 여러 출처에 같은 공고 → 한 번만 해석', async () => {
    const A: Source = { name: 'A', fetch: async () => [raw('2027학년도 광양시 인재육성 장학생 선발', '광양시', 'A')] };
    const B: Source = { name: 'B', fetch: async () => [raw('광양시 인재육성장학금', '광양시', 'B')] };
    const d = deps();
    await run([A, B], d);
    expect(d.extract).toHaveBeenCalledTimes(1);
    expect(d.upsert.mock.calls.flatMap((c) => c[0])).toHaveLength(1);
  });

  it('existingKeys 실패 시 모든 출처를 실패로 기록하고 멈춤', async () => {
    const B: Source = { name: 'B', fetch: async () => [raw('가', '나')] };
    const d = deps();
    d.existingKeys.mockRejectedValue(new Error('DB 연결 실패'));
    await run([B], d);
    expect(d.extract).not.toHaveBeenCalled();
    expect(d.logRun).toHaveBeenCalledWith(expect.objectContaining({ source: 'B', ok: false }));
  });
});
