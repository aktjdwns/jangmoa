import type { Category, Conditions, Scholarship } from './types';

/** Scholarship → DB 행 (snake_case). id는 DB가 만들 수 있게 빈 값이면 넣지 않는다. */
export function scholarshipToRow(s: Scholarship): Record<string, unknown> {
  const row: Record<string, unknown> = {
    dedupe_key: s.dedupeKey,
    title: s.title,
    org: s.org,
    category: s.category,
    tags: s.tags,
    amount_text: s.amountText,
    amount_won: s.amountWon,
    deadline: s.deadline,
    select_count: s.selectCount,
    docs: s.docs,
    docs_load: s.docsLoad,
    stackable: s.stackable,
    conditions: s.conditions,
    uncertain: s.uncertain,
    how_to_apply: s.howToApply,
    poster_url: s.posterUrl,
    source_url: s.sourceUrl,
    source_name: s.sourceName,
    first_seen_at: s.firstSeenAt,
  };
  if (s.id) row.id = s.id;
  return row;
}

const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);
const numOrNull = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : Number(v));
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

export function rowToScholarship(r: Record<string, unknown>): Scholarship {
  const docsLoad = r.docs_load;
  return {
    id: str(r.id),
    dedupeKey: str(r.dedupe_key),
    title: str(r.title),
    org: str(r.org),
    category: (str(r.category, '국가') as Category),
    tags: arr(r.tags),
    amountText: str(r.amount_text),
    amountWon: numOrNull(r.amount_won),
    deadline: strOrNull(r.deadline),
    selectCount: numOrNull(r.select_count),
    docs: arr(r.docs),
    docsLoad: docsLoad === 'low' || docsLoad === 'mid' || docsLoad === 'high' ? docsLoad : null,
    stackable: typeof r.stackable === 'boolean' ? r.stackable : null,
    conditions: (r.conditions && typeof r.conditions === 'object' ? r.conditions : {}) as Conditions,
    uncertain: arr(r.uncertain),
    howToApply: str(r.how_to_apply),
    posterUrl: strOrNull(r.poster_url),
    sourceUrl: str(r.source_url),
    sourceName: str(r.source_name),
    firstSeenAt: str(r.first_seen_at),
  };
}
