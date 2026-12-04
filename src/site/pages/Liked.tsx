import { Link } from 'react-router-dom';
import { eligibility } from '../../shared/eligibility';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { ScholarshipCard } from '../components/ScholarshipCard';
import { useApp } from '../store';
import { byDeadline } from './Home';

export function LikedPage() {
  const app = useApp();
  const now = new Date();
  const items = byDeadline(app.list.filter((s) => app.likes.has(s.id)), now);
  return (
    <>
      <Header loggedIn={app.loggedIn} />
      <div className="wrap" style={{ paddingTop: 32, paddingBottom: 64 }}>
        <h1 className="section-title" style={{ marginBottom: 20 }}>찜한 장학금</h1>
        {!app.loggedIn ? <p><Link to="/login" className="btn">로그인하고 찜 보기</Link></p>
          : items.length === 0 ? <p className="empty">아직 찜한 장학금이 없어요. 카드의 하트를 눌러 보세요.</p>
          : (
            <div className="grid">
              {items.map((s) => (
                <ScholarshipCard key={s.id} s={s} eligibility={eligibility(s, app.profile)} liked
                  onToggleLike={app.toggleLike} now={now} />
              ))}
            </div>
          )}
      </div>
      <Footer lastRun={app.lastRun} />
    </>
  );
}
