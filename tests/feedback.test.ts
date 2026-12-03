import { applyDown, applyUp } from '../src/shared/feedback';
import { DEFAULT_WEIGHTS } from '../src/shared/scoring';
import { baseProfile as p, mk } from './helpers/fixtures';

const s = mk('f1', { tags: ['미디어'] });
const zero = { amount: 0, slack: 0, selectCount: 0, docsLoad: 0, myField: 0, stackable: 0, certainty: 0 };

describe('applyDown', () => {
  it('서류가 많아요 → docsLoad +0.2', () => {
    expect(applyDown(DEFAULT_WEIGHTS, p, s, '서류가 많아요').weights.docsLoad).toBeCloseTo(1.2);
  });
  it('상한 3', () => {
    expect(applyDown({ ...DEFAULT_WEIGHTS, docsLoad: 2.9 }, p, s, '서류가 많아요').weights.docsLoad).toBe(3);
  });
  it('이유별 요소', () => {
    expect(applyDown(DEFAULT_WEIGHTS, p, s, '금액이 작아요').weights.amount).toBeCloseTo(1.2);
    expect(applyDown(DEFAULT_WEIGHTS, p, s, '마감이 촉박해요').weights.slack).toBeCloseTo(1.2);
    expect(applyDown(DEFAULT_WEIGHTS, p, s, '자격이 애매해요').weights.certainty).toBeCloseTo(1.2);
  });
  it('관심 없는 분야 → fieldTags에 없는 태그만 mutedTags에, 가중치 그대로', () => {
    const r = applyDown(DEFAULT_WEIGHTS, p, { ...s, tags: ['이공계', '미디어'] }, '관심 없는 분야예요');
    expect(r.profile.mutedTags).toEqual(['이공계']);
    expect(r.weights).toEqual(DEFAULT_WEIGHTS);
    const again = applyDown(DEFAULT_WEIGHTS, r.profile, { ...s, tags: ['이공계'] }, '관심 없는 분야예요');
    expect(again.profile.mutedTags).toEqual(['이공계']);
  });
  it('입력을 바꾸지 않는다', () => {
    const w = { ...DEFAULT_WEIGHTS };
    applyDown(w, p, s, '서류가 많아요');
    expect(w.docsLoad).toBe(1);
  });
});

describe('applyUp', () => {
  it('w += 0.1·v', () => {
    expect(applyUp(DEFAULT_WEIGHTS, { ...zero, amount: 1 }).amount).toBeCloseTo(1.1);
    expect(applyUp(DEFAULT_WEIGHTS, { ...zero, amount: 1 }).slack).toBe(1);
  });
  it('범위 [0.2, 3]', () => {
    expect(applyUp({ ...DEFAULT_WEIGHTS, amount: 2.95 }, { ...zero, amount: 1 }).amount).toBe(3);
    expect(applyUp({ ...DEFAULT_WEIGHTS, amount: 0.1 }, zero).amount).toBe(0.2);
  });
});
