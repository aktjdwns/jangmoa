import type { Scholarship } from '../src/shared/types';

function clean(x: string): string {
  return x
    .replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】|<[^>]*>/g, '') // 괄호 내용
    .replace(/\d{4}\s*(학년도|년)?/g, '') // 연도
    .replace(/선발|모집|안내|장학생|장학금|공고|신청/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '') // 공백·특수문자
    .toLowerCase();
}

const PLACE = /^([가-힣]{1,4}?(특별자치시|특별자치도|특별시|광역시|시|군|도))/;

/** 기관명: 지자체·지자체 재단이면 앞의 지명만 ("(재)광양시인재육성장학재단" → "광양시") */
function orgKey(org: string): string {
  const base = org.replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, '').replace(/\s+/g, '');
  const m = base.match(PLACE);
  return m ? m[1] : clean(org);
}

/** 같은 장학금이 다른 표기로 올라와도 같은 키가 되게 */
export function dedupeKey(title: string, org: string): string {
  const t = clean(title) || title.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  return `${orgKey(org)}|${t}`;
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
