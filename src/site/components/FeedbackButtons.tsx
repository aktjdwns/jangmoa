import { useState } from 'react';
import { applyDown, applyUp } from '../../shared/feedback';
import { factors } from '../../shared/scoring';
import type { DownReason, Profile, Scholarship, Weights } from '../../shared/types';
import { EMPTY_PROFILE } from '../profileDefaults';
import * as data from '../data';

export const DOWN_REASONS: DownReason[] = ['금액이 작아요', '서류가 많아요', '자격이 애매해요', '마감이 촉박해요', '관심 없는 분야예요'];

type Props = {
  s: Scholarship;
  profile: Profile | null;
  weights: Weights;
  now: Date;
  loggedIn: boolean;
  onChange: (w: Weights, p: Profile | null) => void;
  onNeedLogin?: () => void;
};

export function FeedbackButtons({ s, profile, weights, now, loggedIn, onChange, onNeedLogin }: Props) {
  const [mode, setMode] = useState<'idle' | 'reasons' | 'done' | 'error'>('idle');

  const guard = () => {
    if (!loggedIn) { onNeedLogin?.(); return false; }
    return true;
  };

  const up = async () => {
    if (!guard()) return;
    const w = applyUp(weights, factors(s, profile, now));
    try {
      await data.saveWeights(w);
      await data.addFeedback(s.id, 'up', undefined);
      onChange(w, profile);
      setMode('done');
    } catch { setMode('error'); }
  };

  const down = async (reason: DownReason) => {
    if (!guard()) return;
    const base = profile ?? EMPTY_PROFILE;
    const r = applyDown(weights, base, s, reason);
    try {
      if (reason === '관심 없는 분야예요') await data.saveProfile(r.profile);
      else await data.saveWeights(r.weights);
      await data.addFeedback(s.id, 'down', reason);
      onChange(r.weights, reason === '관심 없는 분야예요' ? r.profile : profile);
      setMode('done');
    } catch { setMode('error'); }
  };

  if (mode === 'done') return <div className="feedback-done" role="status">고마워요! 추천 기준에 반영했어요.</div>;

  return (
    <div className="feedback">
      <button type="button" className="feedback-btn" onClick={up}>도움됨</button>
      <button type="button" className="feedback-btn" aria-pressed={mode === 'reasons'}
        onClick={() => guard() && setMode(mode === 'reasons' ? 'idle' : 'reasons')}>별로예요</button>
      {mode === 'reasons' && (
        <div className="feedback-reasons" role="group" aria-label="별로인 이유">
          {DOWN_REASONS.map((r) => (
            <button key={r} type="button" className="feedback-btn" onClick={() => down(r)}>{r}</button>
          ))}
        </div>
      )}
      {mode === 'error' && <div className="field-hint" role="alert">저장하지 못했어요. 잠시 후 다시 눌러 주세요.</div>}
    </div>
  );
}
