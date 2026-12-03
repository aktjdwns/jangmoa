import { Link } from 'react-router-dom';
import { dday, ddayLabel } from '../../shared/dday';
import type { Eligibility, Scholarship } from '../../shared/types';
import { shortDate } from '../view';
import { EligBadge } from './EligBadge';

type Props = { items: Scholarship[]; now: Date; elig: (s: Scholarship) => Eligibility };

export function UrgentBand({ items, now, elig }: Props) {
  return (
    <section className="urgent" data-testid="urgent-band">
      <div className="wrap urgent-inner">
        <div className="urgent-head">
          <div>
            <span className="urgent-chip">마감 임박</span>
            <h1 className="urgent-title">이번 주에 놓치면 안 되는 장학금</h1>
          </div>
          <div className="urgent-count">마감 3일 이내 · {items.length}건</div>
        </div>
        {items.length === 0 ? (
          <p className="urgent-empty">지금은 3일 안에 마감되는 장학금이 없어요.</p>
        ) : (
          <div className="urgent-grid">
            {items.map((s) => (
              <Link key={s.id} to={`/s/${s.id}`} className="urgent-card">
                <div className="urgent-dday">
                  <div className="urgent-dday-num">{ddayLabel(dday(s.deadline, now))}</div>
                  <div className="urgent-dday-date">{shortDate(s.deadline)}</div>
                </div>
                <div className="urgent-body">
                  <div className="card-meta">{s.category} · {s.org}</div>
                  <div className="urgent-name">{s.title}</div>
                  <div className="card-row">
                    <span className="card-amount">{s.amountText || '금액 확인 필요'}</span>
                    <EligBadge e={elig(s)} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
