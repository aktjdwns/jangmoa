import { DEFAULT_WEIGHTS, factors, score, reasons, recommend } from '../src/shared/scoring';
import { baseProfile as p, mk } from './helpers/fixtures';

const now = new Date('2026-12-03T03:00:00Z'); // KST 12-03 12:00
const base = mk('base');

describe('factors', () => {
  it('금액이 숫자가 아니면 중립 0.5', () => {
    expect(factors({ ...base, amountWon: null, amountText: '등록금 감면' }, p, now).amount).toBe(0.5);
  });
  it('300만원 이상은 1', () => {
    expect(factors({ ...base, amountWon: 6_000_000 }, p, now).amount).toBe(1);
  });
  it('slack: 상시 1, D-2 0.2, D-7 0.6, D-17 1', () => {
    expect(factors({ ...base, deadline: null }, p, now).slack).toBe(1);
    expect(factors({ ...base, deadline: '2026-12-05' }, p, now).slack).toBe(0.2);
    expect(factors({ ...base, deadline: '2026-12-10' }, p, now).slack).toBe(0.6);
    expect(factors({ ...base, deadline: '2026-12-20' }, p, now).slack).toBe(1);
  });
  it('나머지 요소', () => {
    const f = factors({ ...base, selectCount: null, docsLoad: 'high', stackable: false, uncertain: ['a', 'b'], tags: ['미디어'] }, p, now);
    expect(f.selectCount).toBe(0.5);
    expect(f.docsLoad).toBe(0.2);
    expect(f.stackable).toBe(0.3);
    expect(f.certainty).toBeCloseTo(0.32);
    expect(f.myField).toBe(1);
    expect(factors({ ...base, tags: ['미디어'] }, { ...p, mutedTags: ['미디어'] }, now).myField).toBe(0);
    expect(factors({ ...base, tags: ['미디어'] }, null, now).myField).toBe(0);
  });
});

describe('score', () => {
  it('모두 1이면 100', () => {
    expect(score({ amount: 1, slack: 1, selectCount: 1, docsLoad: 1, myField: 1, stackable: 1, certainty: 1 }, DEFAULT_WEIGHTS)).toBe(100);
  });
  it('가중 평균', () => {
    expect(score({ amount: 1, slack: 0, selectCount: 0, docsLoad: 0, myField: 0, stackable: 0, certainty: 0 }, { ...DEFAULT_WEIGHTS, amount: 6 })).toBe(50);
  });
});

describe('recommend', () => {
  it('해당 없음·마감 지난 공고 제외', () => {
    const notEligible = mk('ne', { conditions: { minGpa: 4.0 } });
    const expired = mk('ex', { deadline: '2026-12-01' });
    const ok = mk('ok');
    expect(recommend([notEligible, expired, ok], p, DEFAULT_WEIGHTS, now).map((r) => r.s.id)).toEqual(['ok']);
  });
  it('점수 내림차순', () => {
    const big = mk('big', { amountWon: 3_000_000 });
    const small = mk('small', { amountWon: 100_000 });
    expect(recommend([small, big], p, DEFAULT_WEIGHTS, now).map((r) => r.s.id)).toEqual(['big', 'small']);
  });
});

describe('reasons', () => {
  it('내 분야 가산 문구', () => {
    const media = mk('m', { tags: ['미디어', '이공계'] });
    expect(reasons(media, factors(media, p, now), '지원 가능')).toContain('내 분야(미디어) 가산');
  });
  it('내 분야 문구는 겹친 태그만 쓴다', () => {
    const s = mk('m2', { tags: ['이공계', '미디어', '영상'] });
    expect(reasons(s, factors(s, p, now), '확인 필요', p)).toContain('내 분야(미디어·영상) 가산');
  });
  it('순서와 최대 4개', () => {
    const s = mk('r', { tags: ['영상'], amountText: '300만원', selectCount: 5, docsLoad: 'high', docs: ['자기소개서', '추천서'] });
    const r = reasons(s, factors(s, p, now), '지원 가능');
    expect(r).toEqual(['자격 모두 충족', '300만원', '선발 5명', '내 분야(영상) 가산']);
    expect(reasons(s, factors(s, p, now), '확인 필요')).toEqual(['300만원', '선발 5명', '내 분야(영상) 가산', '자기소개서·추천서 필요']);
  });
});
