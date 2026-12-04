import { useState, type FormEvent } from 'react';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { supabase } from '../supabase';
import { useApp } from '../store';

export function LoginPage() {
  const app = useApp();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) { setMsg('아직 Supabase 설정이 안 되어 있어요 (docs/SETUP.md 1장).'); return; }
    const redirect = window.location.origin + window.location.pathname;
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
    setMsg(error ? `보내지 못했어요: ${error.message}` : '메일함을 확인해 주세요. 메일 속 링크를 누르면 로그인돼요.');
  };

  return (
    <>
      <Header loggedIn={app.loggedIn} />
      <div className="wrap page">
        <h1>{app.loggedIn ? '내 계정' : '로그인'}</h1>
        {app.loggedIn ? (
          <>
            <p>{app.email} 으로 로그인되어 있어요.</p>
            <button type="button" className="btn btn-ghost" onClick={() => supabase?.auth.signOut()}>로그아웃</button>
          </>
        ) : (
          <form onSubmit={send}>
            <p className="card-meta" style={{ fontSize: 14 }}>비밀번호 없이 이메일로 받은 링크를 누르면 로그인돼요. 찜·피드백·내 조건이 휴대폰과 PC에 함께 저장돼요.</p>
            <div className="field"><label htmlFor="email">이메일</label>
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <button type="submit" className="btn">로그인 링크 받기</button>
            {msg && <p role="status">{msg}</p>}
          </form>
        )}
      </div>
      <Footer lastRun={app.lastRun} />
    </>
  );
}
