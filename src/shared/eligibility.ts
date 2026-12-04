import type { Address, Eligibility, Profile, RegionRule, Scholarship } from './types';

type Check = 'pass' | 'fail' | 'unknown';

/** 시·도 이름을 비교용 그룹 키로. 줄임말과 통합 명칭을 같은 곳으로 본다. */
const SIDO_GROUPS: [string, RegExp][] = [
  ['서울', /^서울/], ['부산', /^부산/], ['대구', /^대구/], ['인천', /^인천/], ['대전', /^대전/], ['울산', /^울산/],
  ['세종', /^세종/], ['경기', /^경기/], ['강원', /^강원/], ['충북', /^(충북|충청북)/], ['충남', /^(충남|충청남)/],
  ['전북', /^(전북|전라북)/], ['전남광주', /^(전남|전라남|광주|전남광주)/], ['경북', /^(경북|경상북)/],
  ['경남', /^(경남|경상남)/], ['제주', /^제주/],
];
export function sidoKey(sido: string): string {
  const t = sido.replace(/\s+/g, '');
  return SIDO_GROUPS.find(([, re]) => re.test(t))?.[0] ?? t;
}
const sigunguKey = (x: string) => x.replace(/\s+/g, '').replace(/(시|군|구)$/, '');

function addressMatches(rule: RegionRule, a: Address | null): Check {
  if (!a) return 'unknown';
  if (sidoKey(a.sido) !== sidoKey(rule.sido)) return 'fail';
  if (rule.sigungu && sigunguKey(a.sigungu) !== sigunguKey(rule.sigungu)) return 'fail';
  return 'pass';
}

function regionCheck(rule: RegionRule, p: Profile): Check {
  if (rule.basis === 'student') return addressMatches(rule, p.homeAddress);
  if (rule.basis === 'guardian') return addressMatches(rule, p.familyAddress);
  const a = addressMatches(rule, p.homeAddress);
  const b = addressMatches(rule, p.familyAddress);
  if (a === 'pass' || b === 'pass') return 'pass';
  if (a === 'unknown' || b === 'unknown') return 'unknown';
  return 'fail';
}

/** 자격 판정. 애매하면 절대 '지원 가능'으로 단정하지 않는다. */
export function eligibility(s: Scholarship, p: Profile | null): Eligibility {
  if (!p) return '확인 필요';
  const c = s.conditions ?? {};
  const checks: Check[] = [];

  if (c.schools?.length) {
    checks.push(!p.school ? 'unknown' : c.schools.some((x) => p.school.includes(x) || x.includes(p.school)) ? 'pass' : 'fail');
  }
  if (c.majorKeywords?.length) {
    checks.push(!p.major ? 'unknown' : c.majorKeywords.some((k) => p.major.includes(k)) ? 'pass' : 'fail');
  }
  if (c.years?.length) {
    checks.push(p.year === null ? 'unknown' : c.years.includes(p.year) ? 'pass' : 'fail');
  }
  if (c.minGpa !== undefined && c.minGpa !== null) {
    checks.push(p.gpa === null ? 'unknown' : p.gpa >= c.minGpa ? 'pass' : 'fail');
  }
  if (c.maxIncomeBracket !== undefined && c.maxIncomeBracket !== null) {
    checks.push(p.incomeBracket === null ? 'unknown' : p.incomeBracket <= c.maxIncomeBracket ? 'pass' : 'fail');
  }
  for (const r of c.regions ?? []) checks.push(regionCheck(r, p));

  if (checks.includes('fail')) return '해당 없음';
  if (checks.includes('unknown') || s.uncertain.length > 0) return '확인 필요';
  return '지원 가능';
}
