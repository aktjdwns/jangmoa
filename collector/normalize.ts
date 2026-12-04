import type { Scholarship } from '../src/shared/types';

function clean(x: string): string {
  return x
    .replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】|<[^>]*>/g, '') // 괄호 내용
    .replace(/\d{4}\s*(학년도|년)?/g, '') // 연도
    .replace(/선발|모집|안내|장학생|장학금|공고|신청/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '') // 공백·특수문자
    .toLowerCase();
}

/** 같은 장학금이 다른 표기로 올라와도 같은 키가 되게 */
export function dedupeKey(title: string, org: string): string {
  return `${clean(org)}|${clean(title)}`;
}

const isEmpty = (v: unknown) =>
  v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) ||
  (typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 0);

/** a를 기준으로 b의 값으로 빈 필드를 채운다. firstSeenAt은 더 이른 값. */
export function merge(a: Scholarship, b: Scholarship): Scholarship {
  const out: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (isEmpty(out[k]) && !isEmpty(v)) out[k] = v;
  }
  const m = out as Scholarship;
  m.firstSeenAt = a.firstSeenAt && b.firstSeenAt
    ? (new Date(a.firstSeenAt) <= new Date(b.firstSeenAt) ? a.firstSeenAt : b.firstSeenAt)
    : a.firstSeenAt || b.firstSeenAt;
  return m;
}
