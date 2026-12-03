import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TABS, type Tab } from '../view';

type Props = {
  tab?: Tab;
  onTab?: (t: Tab) => void;
  query?: string;
  onQuery?: (q: string) => void;
  loggedIn?: boolean;
};

export function Header({ tab, onTab, query = '', onQuery, loggedIn }: Props) {
  const [searchOpen, setSearchOpen] = useState(query !== '');
  return (
    <header className="header">
      <div className="wrap header-links">
        <Link to="/profile">내 조건</Link>
        <Link to="/liked">찜한 장학금</Link>
        <Link to="/weights">내 추천 기준</Link>
        <Link to="/login">{loggedIn ? '내 계정' : '로그인'}</Link>
      </div>
      <div className="wrap header-logo">
        <Link to="/" className="logo">장학모아</Link>
        <div className="logo-en">SCHOLARSHIP COLLECTION</div>
      </div>
      {onTab && (
        <nav className="wrap tabs" aria-label="분류">
          {TABS.map((t) => (
            <button key={t} type="button" className={`tab${t === tab ? ' tab-active' : ''}`}
              aria-pressed={t === tab} onClick={() => onTab(t)}>
              {t}
            </button>
          ))}
          <button type="button" className="icon-btn" aria-label="검색" aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A1D24" strokeWidth="2">
              <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
            </svg>
          </button>
        </nav>
      )}
      {onQuery && searchOpen && (
        <div className="wrap search">
          <label className="sr-only" htmlFor="search">장학금 검색</label>
          <input id="search" type="search" placeholder="장학금 이름이나 기관 검색" value={query}
            onChange={(e) => onQuery(e.target.value)} autoFocus />
        </div>
      )}
    </header>
  );
}
