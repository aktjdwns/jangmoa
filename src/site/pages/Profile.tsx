import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Address, Profile as P } from '../../shared/types';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import * as data from '../data';
import { EMPTY_PROFILE } from '../profileDefaults';
import { useApp } from '../store';

const SIDO = ['서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시', '울산광역시', '세종특별자치시',
  '경기도', '강원특별자치도', '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도', '경상남도', '제주특별자치도'];

const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v));

function AddressField({ id, label, hint, value, onChange }: {
  id: string; label: string; hint: string; value: Address | null; onChange: (a: Address | null) => void;
}) {
  const a = value ?? { sido: '', sigungu: '' };
  const set = (x: Partial<Address>) => {
    const n = { ...a, ...x };
    onChange(n.sido === '' && n.sigungu === '' ? null : n);
  };
  return (
    <fieldset className="field" style={{ border: 'none', padding: 0, margin: '0 0 16px' }}>
      <legend>{label}</legend>
      <div className="field-hint">{hint}</div>
      <div className="row2">
        <select aria-label={`${label} 시·도`} id={id} value={a.sido} onChange={(e) => set({ sido: e.target.value })}>
          <option value="">시·도 선택</option>
          {SIDO.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input aria-label={`${label} 시·군·구`} placeholder="시·군·구 (예: 청주시)" value={a.sigungu}
          onChange={(e) => set({ sigungu: e.target.value.trim() })} />
      </div>
    </fieldset>
  );
}

export function ProfileForm({ initial, onSave }: { initial: P; onSave: (p: P) => Promise<void> }) {
  const [p, setP] = useState<P>(initial);
  const [tag, setTag] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => setP(initial), [initial]);
  const set = (x: Partial<P>) => setP({ ...p, ...x });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try { await onSave(p); setMsg('저장했어요.'); } catch (err) { setMsg(err instanceof Error ? err.message : '저장하지 못했어요.'); }
  };
  const addTag = () => {
    const t = tag.trim();
    if (t && !p.fieldTags.includes(t)) set({ fieldTags: [...p.fieldTags, t], mutedTags: p.mutedTags.filter((m) => m !== t) });
    setTag('');
  };

  return (
    <form onSubmit={submit}>
      <div className="field"><label htmlFor="school">학교</label>
        <input id="school" value={p.school} placeholder="예: 청주대학교" onChange={(e) => set({ school: e.target.value })} /></div>
      <div className="field"><label htmlFor="major">학과</label>
        <input id="major" value={p.major} placeholder="예: 신문방송학과" onChange={(e) => set({ major: e.target.value })} /></div>
      <div className="row2">
        <div className="field"><label htmlFor="year">학년</label>
          <select id="year" value={p.year ?? ''} onChange={(e) => set({ year: numOrNull(e.target.value) })}>
            <option value="">선택 안 함</option>
            {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y}학년</option>)}
          </select></div>
        <div className="field"><label htmlFor="gpa">직전 학기 성적</label>
          <input id="gpa" type="number" inputMode="decimal" step="0.01" min="0" max="4.5" placeholder="예: 3.5"
            value={p.gpa ?? ''} onChange={(e) => set({ gpa: numOrNull(e.target.value) })} /></div>
      </div>
      <div className="field"><label htmlFor="income">소득분위 (학자금 지원구간)</label>
        <select id="income" value={p.incomeBracket ?? ''} onChange={(e) => set({ incomeBracket: numOrNull(e.target.value) })}>
          <option value="">모름 / 입력 안 함</option>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n === 0 ? '기초·차상위' : `${n}구간`}</option>)}
        </select>
        <div className="field-hint">모르면 비워 두세요. 소득 조건이 있는 장학금은 "확인 필요"로 보여요.</div></div>
      <AddressField id="home" label="청주 자취지" hint="지금 사는 곳 (본인 주소 기준 장학금에 사용)"
        value={p.homeAddress} onChange={(a) => set({ homeAddress: a })} />
      <AddressField id="family" label="광양 본가(보호자 주소)" hint="부모님 주소 (지역 장학금은 보호자 주소 기준이 많아요)"
        value={p.familyAddress} onChange={(a) => set({ familyAddress: a })} />
      <div className="field">
        <label htmlFor="tag">관심 분야 태그</label>
        <div className="chips">
          {p.fieldTags.map((t) => (
            <span key={t} className="chip">{t}
              <button type="button" aria-label={`${t} 빼기`} onClick={() => set({ fieldTags: p.fieldTags.filter((x) => x !== t) })}>×</button>
            </span>
          ))}
        </div>
        <div className="row2" style={{ marginTop: 8 }}>
          <input id="tag" value={tag} placeholder="예: 광고" onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} />
          <button type="button" className="btn btn-ghost" onClick={addTag}>추가</button>
        </div>
        {p.mutedTags.length > 0 && (
          <>
            <div className="field-hint" style={{ marginTop: 8 }}>관심 없다고 한 분야 (누르면 다시 추천)</div>
            <div className="chips">
              {p.mutedTags.map((t) => (
                <span key={t} className="chip">{t}
                  <button type="button" aria-label={`${t} 다시 추천`} onClick={() => set({ mutedTags: p.mutedTags.filter((x) => x !== t) })}>×</button>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <button type="submit" className="btn">저장</button>
      {msg && <span role="status" style={{ marginLeft: 12, fontSize: 14 }}>{msg}</span>}
    </form>
  );
}

export function ProfilePage() {
  const app = useApp();
  const save = async (p: P) => { await data.saveProfile(p); app.setProfile(p); };
  return (
    <>
      <Header loggedIn={app.loggedIn} />
      <div className="wrap page">
        <h1>내 조건</h1>
        <p className="card-meta" style={{ fontSize: 14 }}>성적·소득분위는 개인정보예요. 로그인한 본인만 볼 수 있게 저장돼요.</p>
        {app.loggedIn ? <ProfileForm initial={app.profile ?? EMPTY_PROFILE} onSave={save} />
          : <p><Link to="/login" className="btn">로그인하고 입력하기</Link></p>}
      </div>
      <Footer lastRun={app.lastRun} />
    </>
  );
}
