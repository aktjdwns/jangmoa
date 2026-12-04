import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MAX_WEIGHT, MIN_WEIGHT } from '../../shared/feedback';
import { DEFAULT_WEIGHTS, FACTORS } from '../../shared/scoring';
import type { Factor, Weights as W } from '../../shared/types';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import * as data from '../data';
import { useApp } from '../store';

export const FACTOR_NAMES: Record<Factor, string> = {
  amount: '금액', slack: '마감 여유', selectCount: '선발 인원', docsLoad: '서류 부담',
  myField: '내 분야', stackable: '중복 수혜', certainty: '확실함',
};

type Props = { weights: W; feedbackCount: number; onSave: (w: W) => void };

export function WeightsView({ weights, feedbackCount, onSave }: Props) {
  return (
    <div className="wrap page">
      <h1>내 추천 기준</h1>
      <p className="card-meta" style={{ fontSize: 14 }}>
        막대가 길수록 추천 점수에서 더 중요하게 봐요. 피드백 {feedbackCount}개 반영.
      </p>
      <div style={{ marginTop: 24 }}>
        {FACTORS.map((k) => (
          <div key={k} className="weight-row">
            <label htmlFor={`w-${k}`} style={{ fontWeight: 700, fontSize: 14 }}>{FACTOR_NAMES[k]}</label>
            <div className="weight-bar" aria-hidden="true">
              <div style={{ width: `${(weights[k] / MAX_WEIGHT) * 100}%` }} />
            </div>
            <span style={{ fontSize: 13, textAlign: 'right' }}>{weights[k].toFixed(1)}</span>
            <input id={`w-${k}`} type="range" min={MIN_WEIGHT} max={MAX_WEIGHT} step={0.1} value={weights[k]}
              onChange={(e) => onSave({ ...weights, [k]: Number(e.target.value) })} />
          </div>
        ))}
      </div>
      <button type="button" className="btn btn-ghost" onClick={() => onSave({ ...DEFAULT_WEIGHTS })}>처음으로 되돌리기</button>
    </div>
  );
}

export function WeightsPage() {
  const app = useApp();
  const [count, setCount] = useState(0);
  useEffect(() => { data.countFeedback().then(setCount).catch(() => {}); }, [app.loggedIn]);
  const save = (w: W) => {
    app.setWeights(w);
    if (app.loggedIn) data.saveWeights(w).catch(() => {});
  };
  return (
    <>
      <Header loggedIn={app.loggedIn} />
      {!app.loggedIn && (
        <div className="wrap notice">지금 바꾼 기준은 이 화면에서만 쓰여요. <Link to="/login">로그인</Link>하면 휴대폰과 PC에 함께 저장돼요.</div>
      )}
      <WeightsView weights={app.weights} feedbackCount={count} onSave={save} />
      <Footer lastRun={app.lastRun} />
    </>
  );
}
