import { rowToScholarship, scholarshipToRow } from '../src/site/data';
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
