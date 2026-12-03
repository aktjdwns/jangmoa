import type { Scholarship } from '../../shared/types';
import { CAT_COLORS } from '../view';

type Props = { s: Scholarship; ddayText: string; isNew: boolean };

/** 포스터가 없을 때 분류 색으로 만드는 카드 앞면 */
export function PosterAuto({ s, ddayText, isNew }: Props) {
  return (
    <div className="poster-auto" style={{ background: CAT_COLORS[s.category] }}>
      <div className="poster-top">
        <span className="poster-cat">{s.category}</span>
        {isNew && <span className="new-badge">NEW</span>}
      </div>
      <div>
        <div className="poster-org">{s.org}</div>
        <div className="poster-title">{s.title}</div>
      </div>
      <div className="poster-bottom">
        <span className="poster-amount">{s.amountText || '금액 확인 필요'}</span>
        <span className="poster-dday">{ddayText}</span>
      </div>
    </div>
  );
}
