import { fetchScholarships, rowToScholarship, scholarshipToRow } from '../src/site/data';
import { mk } from './helpers/fixtures';

describe('row <-> Scholarship', () => {
  it('왕복 변환이 같다 (null 필드 포함)', () => {
    const sample = mk('11111111-1111-1111-1111-111111111111', {
      amountWon: null, deadline: null, selectCount: null, docsLoad: null, stackable: null, posterUrl: null,
      tags: ['미디어'], docs: ['자기소개서'], uncertain: ['추천서'],
      conditions: { regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'guardian' }], minGpa: 3.0 },
    });
    expect(rowToScholarship(scholarshipToRow(sample))).toEqual(sample);
  });
  it('행은 snake_case', () => {
    const row = scholarshipToRow(mk('a'));
    expect(row).toHaveProperty('dedupe_key', 'a');
    expect(row).toHaveProperty('first_seen_at');
    expect(row).toHaveProperty('amount_won');
  });
  it('DB의 빈 값(null 배열 등)을 안전한 기본값으로', () => {
    const r = rowToScholarship({ ...scholarshipToRow(mk('b')), tags: null, docs: null, uncertain: null, conditions: null });
    expect(r.tags).toEqual([]);
    expect(r.docs).toEqual([]);
    expect(r.uncertain).toEqual([]);
    expect(r.conditions).toEqual({});
  });
});

describe('[#7] fetchScholarships', () => {
  // supabase 쿼리 체인 흉내: from().select().or().order().range()
  function fakeClient(total: number) {
    const calls: { or?: string; order?: string; range: [number, number] }[] = [];
    const client = {
      from: (_t: string) => {
        const q: { or?: string; order?: string } = {};
        const chain = {
          select: (_c: string) => chain,
          or: (f: string) => { q.or = f; return chain; },
          order: (c: string) => { q.order = c; return chain; },
          range: async (a: number, b: number) => {
            calls.push({ ...q, range: [a, b] });
            const rows = Array.from({ length: Math.max(0, Math.min(b, total - 1) - a + 1) }, (_, i) => scholarshipToRow(mk(`id${a + i}`)));
            return { data: rows, error: null };
          },
        };
        return chain;
      },
    };
    return { client, calls };
  }

  it('1000건이 넘어도 모두 가져온다 (페이지 단위)', async () => {
    const { client, calls } = fakeClient(2300);
    const list = await fetchScholarships(client as never, new Date('2026-12-04T03:00:00Z'));
    expect(list).toHaveLength(2300);
    expect(calls.map((c) => c.range)).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('마감 30일 넘게 지난 공고는 받지 않고, 마감순 정렬', async () => {
    const { client, calls } = fakeClient(5);
    await fetchScholarships(client as never, new Date('2026-12-04T03:00:00Z'));
    expect(calls[0].or).toBe('deadline.is.null,deadline.gte.2026-11-04');
    expect(calls[0].order).toBe('deadline');
  });
});
