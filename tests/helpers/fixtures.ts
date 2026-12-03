import type { Profile, Scholarship } from '../../src/shared/types';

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

export const mk = (id: string, extra: Partial<Scholarship> = {}): Scholarship =>
  ({ ...baseScholarship, id, dedupeKey: id, ...extra });
