import { Link, useParams } from 'react-router-dom';
import { dday, ddayLabel } from '../../shared/dday';
import { eligibility } from '../../shared/eligibility';
import type { Conditions, Profile, Scholarship } from '../../shared/types';
import { EligBadge } from '../components/EligBadge';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { PosterAuto } from '../components/PosterAuto';
import { useApp } from '../store';

/** 자격 조건을 사람이 읽는 문장 목록으로 */
export function describeConditions(c: Conditions): string[] {
  const out: string[] = [];
  if (c.schools?.length) out.push(`학교: ${c.schools.join(', ')}`);
  if (c.majorKeywords?.length) out.push(`학과: ${c.majorKeywords.join(', ')} 관련`);
  if (c.years?.length) out.push(`학년: ${c.years.join(', ')}학년`);
  if (c.minGpa !== undefined && c.minGpa !== null) out.push(`성적 ${c.minGpa} 이상`);
  if (c.maxIncomeBracket !== undefined && c.maxIncomeBracket !== null) out.push(`소득분위 ${c.maxIncomeBracket}분위 이하`);
  for (const r of c.regions ?? []) {
    const who = r.basis === 'student' ? '본인 주소' : r.basis === 'guardian' ? '보호자 주소' : '본인 또는 보호자 주소';
    out.push(`${who} ${r.sido}${r.sigungu ? ` ${r.sigungu}` : ''}`);
  }
  return out;
}

type Props = { s: Scholarship; profile: Profile | null; now: Date; liked: boolean; onToggleLike: (id: string) => void };

export function DetailView({ s, profile, now, liked, onToggleLike }: Props) {
  const d = dday(s.deadline, now);
  const conds = describeConditions(s.conditions);
  return (
    <div className="wrap page">
      <p><Link to="/">← 홈으로</Link></p>
      <div className="detail-head">
        <div className="card-poster">
          {s.posterUrl ? (
            <div className="poster-img"><img src={s.posterUrl} alt={`${s.title} 포스터`} /></div>
          ) : (
            <PosterAuto s={s} ddayText={ddayLabel(d)} isNew={false} />
          )}
        </div>
        <div>
          <div className="card-meta">{s.category} · {s.org} · {s.sourceName}</div>
          <h1>{s.title}</h1>
          <div className="card-row" style={{ fontSize: 15 }}>
            <span className="card-amount">{s.amountText || '금액 확인 필요'}</span>
            <EligBadge e={eligibility(s, profile)} />
          </div>
          <p className="card-meta" style={{ fontSize: 14, marginTop: 10 }}>
            마감: {s.deadline ? `${s.deadline} (${ddayLabel(d)})` : '상시 모집'}
            {s.selectCount !== null && ` · 선발 ${s.selectCount}명`}
            {s.stackable !== null && ` · 중복 수혜 ${s.stackable ? '가능' : '불가'}`}
          </p>
          <div className="chips" style={{ marginTop: 16 }}>
            <a className="btn" href={s.sourceUrl} target="_blank" rel="noopener noreferrer">원문 공고 보기 ↗</a>
            <button type="button" className="btn btn-ghost" aria-pressed={liked} onClick={() => onToggleLike(s.id)}>
              {liked ? '♥ 찜 해제' : '♡ 찜하기'}
            </button>
          </div>
        </div>
      </div>

      {s.uncertain.length > 0 && (
        <div className="detail-block uncertain">
          <strong>공고 원문에서 확인 필요</strong>
          <ul className="detail-list">{s.uncertain.map((u) => <li key={u}>{u}</li>)}</ul>
        </div>
      )}

      <div className="detail-block">
        <h2>지원 자격</h2>
        {conds.length ? <ul className="detail-list">{conds.map((c) => <li key={c}>{c}</li>)}</ul>
          : <p className="card-meta">정리된 자격 조건이 없어요. 원문 공고를 확인해 주세요.</p>}
      </div>
      <div className="detail-block">
        <h2>제출 서류</h2>
        {s.docs.length ? <ul className="detail-list">{s.docs.map((x) => <li key={x}>{x}</li>)}</ul>
          : <p className="card-meta">원문 공고를 확인해 주세요.</p>}
      </div>
      <div className="detail-block">
        <h2>신청 방법</h2>
        <p style={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>{s.howToApply || '원문 공고를 확인해 주세요.'}</p>
      </div>
    </div>
  );
}

export function Detail() {
  const { id } = useParams();
  const app = useApp();
  const s = app.list.find((x) => x.id === id);
  return (
    <>
      <Header loggedIn={app.loggedIn} />
      {s ? (
        <DetailView s={s} profile={app.profile} now={new Date()} liked={app.likes.has(s.id)} onToggleLike={app.toggleLike} />
      ) : (
        <div className="wrap page">{app.loading ? '불러오는 중…' : <>장학금을 찾을 수 없어요. <Link to="/">홈으로</Link></>}</div>
      )}
      <Footer lastRun={app.lastRun} />
    </>
  );
}
