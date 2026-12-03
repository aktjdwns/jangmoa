import { dday } from './dday';
import { eligibility } from './eligibility';
import type { Eligibility, Factor, Profile, Scholarship, Weights } from './types';

export const FACTORS: Factor[] = ['amount', 'slack', 'selectCount', 'docsLoad', 'myField', 'stackable', 'certainty'];

export const DEFAULT_WEIGHTS: Weights = {
  amount: 1, slack: 1, selectCount: 1, docsLoad: 1, myField: 1, stackable: 1, certainty: 1,
};

export function fieldOverlap(s: Scholarship, p: Profile | null): string[] {
  if (!p) return [];
  if (s.tags.some((t) => p.mutedTags.includes(t))) return [];
  return s.tags.filter((t) => p.fieldTags.includes(t));
}

/** 각 요소 0~1 */
export function factors(s: Scholarship, p: Profile | null, now: Date): Record<Factor, number> {
  const d = dday(s.deadline, now);
  return {
    amount: s.amountWon === null ? 0.5 : Math.min(s.amountWon / 3_000_000, 1),
    slack: d === null ? 1 : d <= 2 ? 0.2 : d <= 7 ? 0.6 : 1,
    selectCount: s.selectCount === null ? 0.5 : Math.min(s.selectCount / 50, 1),
    docsLoad: s.docsLoad === 'low' ? 1 : s.docsLoad === 'high' ? 0.2 : 0.6,
    myField: fieldOverlap(s, p).length > 0 ? 1 : 0,
    stackable: s.stackable === true ? 1 : s.stackable === false ? 0.3 : 0.6,
    certainty: Math.max(0, 1 - 0.34 * s.uncertain.length),
  };
}

export function score(f: Record<Factor, number>, w: Weights): number {
  let num = 0;
  let den = 0;
  for (const k of FACTORS) {
    num += w[k] * f[k];
    den += w[k];
  }
  return den === 0 ? 0 : Math.round((100 * num) / den);
}

export function reasons(s: Scholarship, f: Record<Factor, number>, e: Eligibility, p: Profile | null = null): string[] {
  const out: string[] = [];
  if (e === '지원 가능') out.push('자격 모두 충족');
  if (s.amountText) out.push(s.amountText);
  if (s.selectCount !== null) out.push(`선발 ${s.selectCount}명`);
  if (f.myField === 1) {
    const overlap = p ? fieldOverlap(s, p) : [];
    out.push(`내 분야(${(overlap.length ? overlap : s.tags.slice(0, 1)).join('·')}) 가산`);
  }
  if (s.docsLoad === 'high' && s.docs.length) out.push(`${s.docs.join('·')} 필요`);
  return out.slice(0, 4);
}

export type Recommendation = { s: Scholarship; score: number; reasons: string[] };

export function recommend(list: Scholarship[], p: Profile | null, w: Weights, now: Date): Recommendation[] {
  const out: Recommendation[] = [];
  for (const s of list) {
    const e = eligibility(s, p);
    if (e === '해당 없음') continue;
    const d = dday(s.deadline, now);
    if (d !== null && d < 0) continue;
    const f = factors(s, p, now);
    out.push({ s, score: score(f, w), reasons: reasons(s, f, e, p) });
  }
  return out.sort((a, b) => b.score - a.score);
}
