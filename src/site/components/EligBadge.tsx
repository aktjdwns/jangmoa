import type { Eligibility } from '../../shared/types';
import { ELIG_COLORS } from '../view';

export function EligBadge({ e }: { e: Eligibility }) {
  const c = ELIG_COLORS[e];
  return <span className="elig" style={{ color: c.text, background: c.bg }}>{e}</span>;
}
