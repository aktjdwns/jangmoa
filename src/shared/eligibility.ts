import type { Address, Eligibility, Profile, RegionRule, Scholarship } from './types';

type Check = 'pass' | 'fail' | 'unknown';

function addressMatches(rule: RegionRule, a: Address | null): Check {
  if (!a) return 'unknown';
  if (a.sido !== rule.sido) return 'fail';
  if (rule.sigungu && a.sigungu !== rule.sigungu) return 'fail';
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
