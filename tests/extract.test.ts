import { vi } from 'vitest';
import { makeExtract, parseJsonLoose } from '../collector/extract';
import type { RawNotice } from '../collector/run';

const notice: RawNotice = {
  sourceName: '광양시청', sourceUrl: 'https://gwangyang.go.kr/notice/1', title: '2027 광양시 인재육성 장학생 선발',
  org: '광양시', text: '공고문 본문...', posterUrl: 'https://p/1.png', postedAt: '2026-12-01',
};

const good = {
  category: '지역', tags: ['지역인재'], amountText: '200만원', amountWon: 2000000, deadline: '2026-12-20',
  selectCount: 30, docs: ['신청서', '재학증명서'], docsLoad: 'mid', stackable: false,
  conditions: { regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'guardian' }], minGpa: 3.0 },
  howToApply: '광양시 인재육성재단 방문 접수', uncertain: ['거주 기간 요건'],
};

describe('makeExtract', () => {
  it('정상 JSON → 필드 매핑', async () => {
    const complete = vi.fn(async (_p: string) => '```json\n' + JSON.stringify(good) + '\n```');
    const s = await makeExtract({ complete })(notice);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(complete.mock.calls[0][0]).toContain('공고문 본문');
    expect(s).toMatchObject({
      title: notice.title, org: '광양시', category: '지역', amountWon: 2000000, deadline: '2026-12-20',
      selectCount: 30, docs: ['신청서', '재학증명서'], docsLoad: 'mid', stackable: false,
      uncertain: ['거주 기간 요건'], posterUrl: 'https://p/1.png', sourceUrl: notice.sourceUrl, sourceName: '광양시청',
    });
    expect(s.conditions.regions?.[0].basis).toBe('guardian');
    expect(s.firstSeenAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('hint가 우선', async () => {
    const complete = vi.fn(async (_p: string) => JSON.stringify(good));
    const s = await makeExtract({ complete })({ ...notice, hint: { category: '교내', deadline: '2026-12-31' } });
    expect(s.category).toBe('교내');
    expect(s.deadline).toBe('2026-12-31');
  });

  it('hint의 지역 조건은 AI가 지역을 못 찾았을 때만 채우고, 다른 조건은 지우지 않음', async () => {
    const hintRegion = { sido: '전라남도', sigungu: '광양시', basis: 'guardian' as const };
    const noRegion = { ...good, conditions: { minGpa: 3.0 } };
    const a = await makeExtract({ complete: async () => JSON.stringify(noRegion) })({ ...notice, hint: { category: '지역', conditions: { regions: [hintRegion] } } });
    expect(a.conditions).toEqual({ minGpa: 3.0, regions: [hintRegion] });
    const withRegion = { ...good, conditions: { minGpa: 3.0, regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'student' }] } };
    const b = await makeExtract({ complete: async () => JSON.stringify(withRegion) })({ ...notice, hint: { category: '지역', conditions: { regions: [hintRegion] } } });
    expect(b.conditions.regions?.[0].basis).toBe('student');
    expect(b.conditions.minGpa).toBe(3.0);
  });

  it('잘못된 값은 버린다 (분류·날짜·docsLoad)', async () => {
    const complete = vi.fn(async (_p: string) => JSON.stringify({ ...good, category: '기타', deadline: '12월 20일', docsLoad: 'huge', amountWon: '200만' }));
    const s = await makeExtract({ complete })(notice);
    expect(s.category).toBe('국가');
    expect(s.deadline).toBeNull();
    expect(s.docsLoad).toBeNull();
    expect(s.amountWon).toBeNull();
  });

  it('JSON이 아니면 공고 전체 확인 필요', async () => {
    const s = await makeExtract({ complete: async () => '죄송합니다' })(notice);
    expect(s.uncertain).toEqual(['공고 전체']);
    expect(s.category).toBe('국가');
    expect(s.amountWon).toBeNull();
    expect(s.title).toBe(notice.title);
  });

  it('호출 실패해도 예외를 던지지 않음', async () => {
    const s = await makeExtract({ complete: async () => { throw new Error('429'); } })({ ...notice, hint: { category: '교내' } });
    expect(s.uncertain).toEqual(['공고 전체']);
    expect(s.category).toBe('교내');
  });
});

describe('parseJsonLoose', () => {
  it('앞뒤 설명이 붙어도 객체를 찾는다', () => {
    expect(parseJsonLoose('결과입니다: {"a":1} 끝')).toEqual({ a: 1 });
    expect(parseJsonLoose('없음')).toBeNull();
  });
});
