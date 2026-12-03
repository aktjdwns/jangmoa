import { eligibility } from '../src/shared/eligibility';
import type { Profile, Scholarship } from '../src/shared/types';

export const baseProfile: Profile = {
  school: '청주대학교', major: '신문방송학과', year: 3, gpa: 3.5, incomeBracket: 6,
  homeAddress: { sido: '충청북도', sigungu: '청주시' },
  familyAddress: { sido: '전라남도', sigungu: '광양시' },
  fieldTags: ['미디어', '영상', '언론', '방송'], mutedTags: [],
};

export const baseScholarship: Scholarship = {
  id: 's1', dedupeKey: 'k1', title: '테스트 장학금', org: '테스트 재단', category: '국가', tags: [],
  amountText: '100만원', amountWon: 1_000_000, deadline: '2026-12-20', selectCount: 10,
  docs: [], docsLoad: 'low', stackable: true, conditions: {}, uncertain: [], howToApply: '',
  posterUrl: null, sourceUrl: 'https://example.com', sourceName: '테스트', firstSeenAt: '2026-12-01T00:00:00Z',
};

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
  it('프로필 없음 → 확인 필요', () => {
    expect(eligibility(withCond({}), null)).toBe('확인 필요');
  });
});
