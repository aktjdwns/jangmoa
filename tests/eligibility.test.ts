import { eligibility } from '../src/shared/eligibility';
import type { Scholarship } from '../src/shared/types';
import { baseProfile, baseScholarship } from './helpers/fixtures';

const withCond = (conditions: Scholarship['conditions'], extra: Partial<Scholarship> = {}): Scholarship =>
  ({ ...baseScholarship, conditions, ...extra });

describe('eligibility', () => {
  it('광양 보호자 주소 기준 → 지원 가능', () => {
    expect(eligibility(withCond({ regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'guardian' }] }), baseProfile)).toBe('지원 가능');
  });
  it('광양 학생 주소 기준 → 해당 없음', () => {
    expect(eligibility(withCond({ regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'student' }] }), baseProfile)).toBe('해당 없음');
  });
  it('either는 둘 중 하나만 맞아도 통과', () => {
    expect(eligibility(withCond({ regions: [{ sido: '충청북도', basis: 'either' }] }), baseProfile)).toBe('지원 가능');
  });
  it('성적 3.7 이상 요구 → 해당 없음', () => {
    expect(eligibility(withCond({ minGpa: 3.7 }), baseProfile)).toBe('해당 없음');
  });
  it('소득분위 미입력 + 소득 조건 → 확인 필요', () => {
    expect(eligibility(withCond({ maxIncomeBracket: 8 }), { ...baseProfile, incomeBracket: null })).toBe('확인 필요');
  });
  it('조건 다 맞아도 uncertain 있으면 확인 필요', () => {
    expect(eligibility(withCond({}, { uncertain: ['추천서 필요 여부'] }), baseProfile)).toBe('확인 필요');
  });
  it('학과 키워드 신문방송 → 지원 가능, 미디어 키워드 → 해당 없음', () => {
    expect(eligibility(withCond({ majorKeywords: ['신문방송'] }), baseProfile)).toBe('지원 가능');
    expect(eligibility(withCond({ majorKeywords: ['미디어'] }), baseProfile)).toBe('해당 없음');
  });
  it('학교·학년 조건', () => {
    expect(eligibility(withCond({ schools: ['청주대학교'], years: [3, 4] }), baseProfile)).toBe('지원 가능');
    expect(eligibility(withCond({ years: [1] }), baseProfile)).toBe('해당 없음');
  });
  it('실패가 하나라도 있으면 알 수 없음보다 해당 없음 우선', () => {
    expect(eligibility(withCond({ minGpa: 4.0, maxIncomeBracket: 8 }), { ...baseProfile, incomeBracket: null })).toBe('해당 없음');
  });
  it('시·도 줄임말과 통합 명칭(전남광주통합특별시)을 같은 곳으로 본다', () => {
    expect(eligibility(withCond({ regions: [{ sido: '전남', sigungu: '광양시', basis: 'guardian' }] }), baseProfile)).toBe('지원 가능');
    expect(eligibility(withCond({ regions: [{ sido: '전남광주통합특별시', sigungu: '광양시', basis: 'guardian' }] }), baseProfile)).toBe('지원 가능');
    expect(eligibility(withCond({ regions: [{ sido: '충북', sigungu: '청주', basis: 'student' }] }), baseProfile)).toBe('지원 가능');
    expect(eligibility(withCond({ regions: [{ sido: '경상남도', basis: 'guardian' }] }), baseProfile)).toBe('해당 없음');
  });
  it('프로필 없음 → 확인 필요', () => {
    expect(eligibility(withCond({}), null)).toBe('확인 필요');
  });
});
