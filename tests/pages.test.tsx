import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { DEFAULT_WEIGHTS } from '../src/shared/scoring';
import { baseProfile as p, mk } from './helpers/fixtures';

vi.mock('../src/site/data', () => ({
  saveWeights: vi.fn(async () => {}),
  saveProfile: vi.fn(async () => {}),
  addFeedback: vi.fn(async () => {}),
}));

import * as data from '../src/site/data';
import { FeedbackButtons } from '../src/site/components/FeedbackButtons';
import { DetailView } from '../src/site/pages/Detail';
import { WeightsView } from '../src/site/pages/Weights';

const now = new Date('2026-12-03T03:00:00Z');
const s = mk('s1', { tags: ['미디어'], docsLoad: 'high', docs: ['자기소개서'] });

describe('FeedbackButtons', () => {
  it('별로예요 → 서류가 많아요 → docsLoad 1.2로 저장', async () => {
    const onChange = vi.fn();
    render(<FeedbackButtons s={s} profile={p} weights={DEFAULT_WEIGHTS} now={now} loggedIn onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: '별로예요' }));
    await userEvent.click(screen.getByRole('button', { name: '서류가 많아요' }));
    expect(data.saveWeights).toHaveBeenCalledWith(expect.objectContaining({ docsLoad: 1.2 }));
    expect(data.addFeedback).toHaveBeenCalledWith('s1', 'down', '서류가 많아요');
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByText(/반영했어요/)).toBeInTheDocument();
  });
  it('도움됨 → 높은 요소 가중치 증가', async () => {
    vi.mocked(data.saveWeights).mockClear();
    render(<FeedbackButtons s={s} profile={p} weights={DEFAULT_WEIGHTS} now={now} loggedIn onChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: '도움됨' }));
    const w = vi.mocked(data.saveWeights).mock.calls[0][0];
    expect(w.myField).toBeCloseTo(1.1);
    expect(data.addFeedback).toHaveBeenCalledWith('s1', 'up', undefined);
  });
  it('관심 없는 분야 → 프로필 mutedTags 저장', async () => {
    const x = mk('s2', { tags: ['이공계'] });
    render(<FeedbackButtons s={x} profile={p} weights={DEFAULT_WEIGHTS} now={now} loggedIn onChange={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: '별로예요' }));
    await userEvent.click(screen.getByRole('button', { name: '관심 없는 분야예요' }));
    expect(data.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ mutedTags: ['이공계'] }));
  });
  it('로그인 안 했으면 로그인 안내', async () => {
    const onNeedLogin = vi.fn();
    render(<FeedbackButtons s={s} profile={null} weights={DEFAULT_WEIGHTS} now={now} loggedIn={false} onChange={() => {}} onNeedLogin={onNeedLogin} />);
    await userEvent.click(screen.getByRole('button', { name: '도움됨' }));
    expect(onNeedLogin).toHaveBeenCalled();
  });
});

describe('DetailView', () => {
  it('uncertain 항목을 확인 필요 문구로, 원문 링크는 새 탭', () => {
    const d = mk('d1', { uncertain: ['추천서 필요 여부'], sourceUrl: 'https://example.com/n/1', docs: ['재학증명서'], howToApply: '학과 사무실 방문' });
    render(<MemoryRouter><DetailView s={d} profile={p} now={now} liked={false} onToggleLike={() => {}} /></MemoryRouter>);
    expect(screen.getByText(/추천서 필요 여부/)).toBeInTheDocument();
    expect(screen.getByText(/공고 원문에서 확인 필요/)).toBeInTheDocument();
    const a = screen.getByRole('link', { name: /원문 공고 보기/ });
    expect(a).toHaveAttribute('href', 'https://example.com/n/1');
    expect(a).toHaveAttribute('target', '_blank');
    expect(screen.getByText('재학증명서')).toBeInTheDocument();
    expect(screen.getByText('학과 사무실 방문')).toBeInTheDocument();
  });
  it('자격 조건을 사람이 읽는 문장으로', () => {
    const d = mk('d2', { conditions: { minGpa: 3.0, regions: [{ sido: '전라남도', sigungu: '광양시', basis: 'guardian' }] } });
    render(<MemoryRouter><DetailView s={d} profile={p} now={now} liked={false} onToggleLike={() => {}} /></MemoryRouter>);
    expect(screen.getByText('성적 3 이상')).toBeInTheDocument();
    expect(screen.getByText('보호자 주소 전라남도 광양시')).toBeInTheDocument();
  });
});

describe('WeightsView', () => {
  it('한국어 요소 이름, 피드백 개수, 초기화', async () => {
    const onSave = vi.fn();
    render(<WeightsView weights={{ ...DEFAULT_WEIGHTS, amount: 2 }} feedbackCount={5} onSave={onSave} />);
    for (const n of ['금액', '마감 여유', '선발 인원', '서류 부담', '내 분야', '중복 수혜', '확실함']) {
      expect(screen.getByText(n)).toBeInTheDocument();
    }
    expect(screen.getByText(/피드백 5개 반영/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '처음으로 되돌리기' }));
    expect(onSave).toHaveBeenCalledWith(DEFAULT_WEIGHTS);
  });
});
