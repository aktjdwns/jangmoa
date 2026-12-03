import { FACTORS } from './scoring';
import type { DownReason, Factor, Profile, Scholarship, Weights } from './types';

export const MIN_WEIGHT = 0.2;
export const MAX_WEIGHT = 3;

const clamp = (x: number) => Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, Math.round(x * 1000) / 1000));

function clampAll(w: Weights): Weights {
  const out = { ...w };
  for (const k of FACTORS) out[k] = clamp(out[k]);
  return out;
}

/** [도움됨]: 그 장학금이 높게 받은 요소를 조금 올린다 */
export function applyUp(w: Weights, f: Record<Factor, number>): Weights {
  const out = { ...w };
  for (const k of FACTORS) out[k] = w[k] + 0.1 * f[k];
  return clampAll(out);
}

const DOWN_FACTOR: Partial<Record<DownReason, Factor>> = {
  '금액이 작아요': 'amount',
  '서류가 많아요': 'docsLoad',
  '마감이 촉박해요': 'slack',
  '자격이 애매해요': 'certainty',
};

/** [별로예요] + 이유 */
export function applyDown(w: Weights, p: Profile, s: Scholarship, reason: DownReason): { weights: Weights; profile: Profile } {
  const weights = { ...w };
  let profile = p;
  const factor = DOWN_FACTOR[reason];
  if (factor) {
    weights[factor] += 0.2;
  } else {
    const muted = [...p.mutedTags];
    for (const t of s.tags) if (!p.fieldTags.includes(t) && !muted.includes(t)) muted.push(t);
    profile = { ...p, mutedTags: muted };
  }
  return { weights: clampAll(weights), profile };
}
