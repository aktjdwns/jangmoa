import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { homeSections, HomeView } from '../src/site/pages/Home';
import { DEFAULT_WEIGHTS } from '../src/shared/scoring';
import { baseProfile as p, mk } from './helpers/fixtures';

const now = new Date('2026-12-03T03:00:00Z'); // KST 12-03 12:00
const d1 = mk('d1', { title: '광양시 인재육성 장학금', org: '광양시', category: '지역', deadline: '2026-12-04', firstSeenAt: '2026-12-02T00:00:00Z' });
const d5 = mk('d5', { title: '영상 창작 장학금', org: '○○재단', category: '분야', tags: ['영상'], deadline: '2026-12-08' });
const always = mk('al', { title: '상시 장학금', org: '청주대학교', category: '교내', deadline: null });
const expired = mk('ex', { title: '지난 장학금', org: '충청북도', category: '지역', deadline: '2026-12-01' });
const list = [expired, always, d5, d1];

describe('homeSections', () => {
  it('마감 임박은 D-0~3만', () => {
    const r = homeSections([d1, d5, always, expired], p, DEFAULT_WEIGHTS, now, '전체');
    expect(r.urgent.map((x) => x.id)).toEqual(['d1']);
  });
  it('새 장학금: 마감 순 → 상시 → 마감 지난 것', () => {
    const r = homeSections(list, p, DEFAULT_WEIGHTS, now, '전체');
    expect(r.fresh.map((x) => x.id)).toEqual(['d1', 'd5', 'al', 'ex']);
  });
  it('탭 필터: 내 분야 = 분야', () => {
    const f = homeSections(list, p, DEFAULT_WEIGHTS, now, '내 분야').fresh;
    expect(f.length).toBeGreaterThan(0);
    expect(f.every((x) => x.category === '분야')).toBe(true);
  });
  it('검색은 공백을 무시', () => {
    const f = homeSections(list, p, DEFAULT_WEIGHTS, now, '전체', '광양 시').fresh;
    expect(f.map((x) => x.id)).toEqual(['d1']);
  });
  it('추천은 마감 지난 것 제외, 내 분야는 myField=1만', () => {
    const r = homeSections(list, p, DEFAULT_WEIGHTS, now, '전체');
    expect(r.recommended.map((x) => x.s.id)).not.toContain('ex');
    expect(r.field.map((x) => x.id)).toEqual(['d5']);
  });
});

describe('HomeView 렌더', () => {
  const view = (items = list) =>
    render(
      <MemoryRouter>
        <HomeView list={items} profile={p} weights={DEFAULT_WEIGHTS} likes={new Set()} now={now}
          lastRun="2026-12-03T10:00:00Z" onToggleLike={() => {}} />
      </MemoryRouter>,
    );
  it('마감 임박 띠에 D-1, NEW, 자격 라벨', () => {
    view();
    const band = screen.getByTestId('urgent-band');
    expect(within(band).getByText('D-1')).toBeInTheDocument();
    expect(within(band).getByText('지원 가능')).toBeInTheDocument();
    expect(screen.getAllByText('NEW').length).toBeGreaterThan(0);
  });
  it('하단 마지막 업데이트 (KST)', () => {
    view();
    expect(screen.getByText(/마지막 업데이트 2026\.12\.03 19:00/)).toBeInTheDocument();
  });
  it('데이터 없으면 빈 상태', () => {
    view([]);
    expect(screen.getByText('아직 수집된 장학금이 없어요')).toBeInTheDocument();
  });
});
