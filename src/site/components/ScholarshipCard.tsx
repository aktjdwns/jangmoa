import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { dday, ddayLabel, isNew as isNewFn } from '../../shared/dday';
import type { Eligibility, Scholarship } from '../../shared/types';
import { EligBadge } from './EligBadge';
import { PosterAuto } from './PosterAuto';

type Props = {
  s: Scholarship;
  eligibility: Eligibility;
  liked: boolean;
  onToggleLike: (id: string) => void;
  now: Date;
  score?: number;
  reasons?: string[];
  children?: ReactNode;
};

export function ScholarshipCard({ s, eligibility, liked, onToggleLike, now, score, reasons, children }: Props) {
  const d = dday(s.deadline, now);
  const label = ddayLabel(d);
  const fresh = isNewFn(s.firstSeenAt, now);
  const expired = d !== null && d < 0;
  return (
    <article className={`card${expired ? ' card-expired' : ''}`}>
      <Link to={`/s/${s.id}`} className="card-poster" aria-label={`${s.title} 자세히 보기`}>
        {s.posterUrl ? (
          <div className="poster-img">
            <img src={s.posterUrl} alt="" loading="lazy" />
            <span className="poster-img-dday">{label}</span>
            {fresh && <span className="new-badge poster-img-new">NEW</span>}
          </div>
        ) : (
          <PosterAuto s={s} ddayText={label} isNew={fresh} />
        )}
      </Link>
      <div className="card-info">
        <div className="card-text">
          <div className="card-meta">{s.category} · {s.org}</div>
          <Link to={`/s/${s.id}`} className="card-title">{s.title}</Link>
          <div className="card-row">
            <span className="card-amount">{s.amountText || '금액 확인 필요'}</span>
            <EligBadge e={eligibility} />
          </div>
          {score !== undefined && (
            <div className="card-score">추천 {score}점{reasons?.length ? ` · ${reasons.join(' · ')}` : ''}</div>
          )}
        </div>
        <button
          type="button"
          className="heart"
          aria-label={liked ? '찜 해제' : '찜하기'}
          aria-pressed={liked}
          onClick={() => onToggleLike(s.id)}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={liked ? '#D7263D' : 'none'}
            stroke={liked ? '#D7263D' : '#4A4A4A'} strokeWidth="2">
            <path d="M12 20s-7-4.5-9-9c-1.3-3 .7-6.5 4-6.5 2 0 3.6 1.2 5 3 1.4-1.8 3-3 5-3 3.3 0 5.3 3.5 4 6.5-2 4.5-9 9-9 9z" />
          </svg>
        </button>
      </div>
      {children}
    </article>
  );
}
