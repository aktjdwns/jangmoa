import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { FeedbackButtons } from '../components/FeedbackButtons';
import { dday, isUrgent } from '../../shared/dday';
import { eligibility } from '../../shared/eligibility';
import { factors, recommend, type Recommendation } from '../../shared/scoring';
import type { Profile, Scholarship, Weights } from '../../shared/types';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { ScholarshipCard } from '../components/ScholarshipCard';
import { Section } from '../components/Section';
import { UrgentBand } from '../components/UrgentBand';
import { useApp } from '../store';
import type { Tab } from '../view';

export type HomeSections = {
  urgent: Scholarship[];
  recommended: Recommendation[];
  field: Scholarship[];
  fresh: Scholarship[];
};

/** 마감 있는 것 D 오름차순 → 상시 → 마감 지난 것 */
export function byDeadline(list: Scholarship[], now: Date): Scholarship[] {
  const rank = (s: Scholarship) => {
    const d = dday(s.deadline, now);
    if (d === null) return [1, 0];
    if (d < 0) return [2, -d];
    return [0, d];
  };
  return [...list].sort((a, b) => {
    const [ga, va] = rank(a);
    const [gb, vb] = rank(b);
    return ga - gb || va - vb || a.title.localeCompare(b.title, 'ko');
  });
}

const squash = (x: string) => x.replace(/\s+/g, '').toLowerCase();

export function homeSections(
  list: Scholarship[], p: Profile | null, w: Weights, now: Date, tab: Tab, query = '',
): HomeSections {
  const urgent = list
    .filter((s) => isUrgent(dday(s.deadline, now)))
    .sort((a, b) => (dday(a.deadline, now) ?? 0) - (dday(b.deadline, now) ?? 0));
  const recommended = recommend(list, p, w, now).slice(0, 8);
  const live = list.filter((s) => {
    const d = dday(s.deadline, now);
    return d === null || d >= 0;
  });
  const field = byDeadline(live.filter((s) => factors(s, p, now).myField === 1), now).slice(0, 8);
  const cat = tab === '내 분야' ? '분야' : tab;
  let fresh = tab === '전체' ? list : list.filter((s) => s.category === cat);
  const q = squash(query);
  if (q) fresh = fresh.filter((s) => squash(s.title + s.org).includes(q));
  return { urgent, recommended, field, fresh: byDeadline(fresh, now) };
}

export type HomeViewProps = {
  list: Scholarship[];
  profile: Profile | null;
  weights: Weights;
  likes: Set<string>;
  now: Date;
  lastRun: string | null;
  loggedIn?: boolean;
  loading?: boolean;
  error?: string | null;
  demo?: boolean;
  onToggleLike: (id: string) => void;
  renderFeedback?: (r: Recommendation) => ReactNode;
};

export function HomeView(props: HomeViewProps) {
  const { list, profile, weights, likes, now, lastRun, onToggleLike, renderFeedback } = props;
  const [tab, setTab] = useState<Tab>('전체');
  const [query, setQuery] = useState('');
  const r = homeSections(list, profile, weights, now, tab, query);
  const elig = (s: Scholarship) => eligibility(s, profile);
  const card = (s: Scholarship, extra: Partial<{ score: number; reasons: string[]; children: ReactNode }> = {}) => (
    <ScholarshipCard key={s.id} s={s} eligibility={elig(s)} liked={likes.has(s.id)} onToggleLike={onToggleLike}
      now={now} {...extra} />
  );
  const empty = list.length === 0;

  return (
    <>
      <Header tab={tab} onTab={setTab} query={query} onQuery={setQuery} loggedIn={props.loggedIn} />
      <main>
        {props.demo && (
          <div className="wrap notice">예시 데이터입니다 · Supabase 설정(.env.local)을 마치면 실제 수집된 장학금이 나와요</div>
        )}
        {props.error && <div className="wrap notice notice-error">장학금을 불러오지 못했어요: {props.error}</div>}
        {!profile && !empty && (
          <div className="wrap notice">로그인하고 내 조건을 입력하면 지원 가능 여부와 맞춤 추천이 정확해져요.</div>
        )}
        <UrgentBand items={r.urgent} now={now} elig={elig} />
        {props.loading ? (
          <div className="wrap empty">불러오는 중…</div>
        ) : empty ? (
          <div className="wrap empty">
            <p className="empty-title">아직 수집된 장학금이 없어요</p>
            <p>자동 수집이 한 번 돌고 나면 여기에 장학금이 채워져요.</p>
          </div>
        ) : (
          <>
            {r.recommended.length > 0 && (
              <Section en="TODAY'S PICK" title="오늘의 추천" sub="내 조건과 추천 기준으로 점수가 높은 순">
                <div className="grid">
                  {r.recommended.map((x) =>
                    card(x.s, { score: x.score, reasons: x.reasons, children: renderFeedback?.(x) }))}
                </div>
              </Section>
            )}
            {r.field.length > 0 && (
              <Section en="FOR MY MAJOR" title="내 분야 추천"
                sub={(profile?.fieldTags ?? []).join(' · ') || '미디어 · 영상 · 언론 · 방송'}>
                <div className="grid">{r.field.map((s) => card(s))}</div>
              </Section>
            )}
            <Section en="NEW ARRIVALS" title="새로 들어온 장학금" sub={`${tab} · ${r.fresh.length}건 · 마감 가까운 순`}>
              {r.fresh.length === 0 ? (
                <div className="empty">조건에 맞는 장학금이 없어요.</div>
              ) : (
                <div className="grid">{r.fresh.map((s) => card(s))}</div>
              )}
            </Section>
          </>
        )}
      </main>
      <Footer lastRun={lastRun} />
    </>
  );
}

export function Home() {
  const app = useApp();
  const navigate = useNavigate();
  const now = new Date();
  const renderFeedback = (r: Recommendation) => (
    <FeedbackButtons s={r.s} profile={app.profile} weights={app.weights} now={now} loggedIn={app.loggedIn}
      onNeedLogin={() => navigate('/login')}
      onChange={(w, p) => { app.setWeights(w); if (p) app.setProfile(p); }} />
  );
  return (
    <HomeView list={app.list} profile={app.profile} weights={app.weights} likes={app.likes} now={now}
      lastRun={app.lastRun} loggedIn={app.loggedIn} loading={app.loading} error={app.error} demo={app.demo}
      onToggleLike={app.toggleLike} renderFeedback={renderFeedback} />
  );
}
