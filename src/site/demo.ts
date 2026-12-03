import type { Scholarship } from '../shared/types';

/** 설정(.env.local)이 없을 때 개발 화면에서만 보여 주는 예시 데이터. 배포 사이트에는 나오지 않는다. */
export function demoScholarships(now: Date): Scholarship[] {
  const day = (n: number) => {
    const d = new Date(now.getTime() + n * 86400000);
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(d);
  };
  const recent = new Date(now.getTime() - 86400000).toISOString();
  const old = new Date(now.getTime() - 10 * 86400000).toISOString();
  const base = {
    tags: [] as string[], amountWon: null as number | null, selectCount: null as number | null, docs: [] as string[],
    docsLoad: 'mid' as const, stackable: null as boolean | null, conditions: {}, uncertain: [] as string[],
    howToApply: '공고 원문을 확인하세요.', posterUrl: null as string | null, sourceUrl: 'https://example.com', sourceName: '예시',
  };
  const mk = (id: string, x: Partial<Scholarship>): Scholarship =>
    ({ ...base, id, dedupeKey: id, title: '', org: '', category: '국가', amountText: '', deadline: null, firstSeenAt: old, ...x });
  return [
    mk('u1', { category: '교내', org: '청주대학교', title: '성적우수 장학금', amountText: '등록금 50%', deadline: day(1), firstSeenAt: recent, conditions: { schools: ['청주대학교'], minGpa: 3.0 } }),
    mk('u2', { category: '지역', org: '광양시', title: '인재육성 장학금', amountText: '200만원', amountWon: 2000000, deadline: day(2), conditions: { regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'guardian' }] } }),
    mk('u3', { category: '지역', org: '충청북도', title: '지역인재 장학금', amountText: '150만원', amountWon: 1500000, deadline: day(3), uncertain: ['거주 기간 요건'] }),
    mk('p1', { category: '분야', org: '예시 문화재단', title: '영상 콘텐츠 창작 장학금', tags: ['영상', '미디어'], amountText: '200만원', amountWon: 2000000, deadline: day(18), selectCount: 20, docsLoad: 'high', docs: ['포트폴리오', '자기소개서'], firstSeenAt: recent }),
    mk('p2', { category: '분야', org: '예시 언론재단', title: '미디어 인재 장학금', tags: ['언론', '방송'], amountText: '300만원', amountWon: 3000000, deadline: day(9), selectCount: 10, stackable: true, conditions: { minGpa: 3.0 } }),
    mk('n1', { category: '교내', org: '청주대학교', title: '가계곤란 장학금', amountText: '등록금 감면', deadline: day(11), firstSeenAt: recent, conditions: { maxIncomeBracket: 8 } }),
    mk('n2', { category: '국가', org: '한국장학재단', title: '국가장학금 Ⅰ유형', amountText: '소득분위별 차등', deadline: day(15), firstSeenAt: recent, conditions: { maxIncomeBracket: 8 } }),
    mk('n3', { category: '지역', org: '청주시', title: '대학생 장학금', amountText: '100만원', amountWon: 1000000, deadline: day(22), conditions: { regions: [{ sido: '충청북도', sigungu: '청주시', basis: 'student' }] } }),
    mk('n4', { category: '분야', org: '예시 과학재단', title: '이공계 우수 장학금', tags: ['이공계'], amountText: '300만원', amountWon: 3000000, deadline: day(28), conditions: { majorKeywords: ['공학', '자연과학'] } }),
    mk('n5', { category: '국가', org: '예시 복지재단', title: '상시 생활비 지원 장학금', amountText: '월 30만원', deadline: null }),
    mk('n6', { category: '지역', org: '전라남도', title: '지난 장학금 예시', amountText: '100만원', deadline: day(-2) }),
  ];
}
