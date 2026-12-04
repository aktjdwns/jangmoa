import { readFileSync } from 'node:fs';
import { boardSource, parseList } from '../collector/sources/board';
import { BOARDS, EXCLUDED_BOARDS } from '../collector/sources/boards.config';

const fx = (n: string) => readFileSync(`tests/fixtures/${n}`, 'utf-8');
const cj = BOARDS.find((b) => b.name === '청주시')!;
const gy = BOARDS.find((b) => b.name === '광양시')!;

describe('boards.config', () => {
  it('청주시·광양시 설정, 광양시는 보호자 주소 기준 힌트', () => {
    expect(cj.category).toBe('지역');
    expect(cj.hintRegion).toEqual({ sido: '충청북도', sigungu: '청주시', basis: 'either' });
    expect(gy.hintRegion).toEqual({ sido: '전라남도', sigungu: '광양시', basis: 'guardian' });
    expect(gy.delayMs).toBeGreaterThanOrEqual(10000); // robots.txt Crawl-delay: 10
  });
  it('robots.txt로 막힌 곳은 제외 목록에 이유와 함께', () => {
    const names = EXCLUDED_BOARDS.map((x) => x.name);
    expect(names).toEqual(expect.arrayContaining(['청주대학교', '충청북도', '전라남도']));
    expect(EXCLUDED_BOARDS.every((x) => x.reason.length > 0)).toBe(true);
  });
});

describe('parseList', () => {
  it('청주시: 장학 글만, 절대 URL, 날짜', () => {
    const items = parseList(fx('board-cheongju-list.html'), cj);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      expect(it.title).toContain('장학');
      expect(it.url).toMatch(/^https:\/\/www\.cheongju\.go\.kr\/www\/selectBbsNttView\.do\?/);
      expect(it.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(items[0].title).not.toMatch(/\s{2,}/);
  });
  it('광양시: 키워드 없는 글은 버림, 새글 표시 제거', () => {
    const all = parseList(fx('board-gwangyang-list.html'), { ...gy, keyword: '' });
    expect(all.length).toBeGreaterThanOrEqual(10);
    expect(all.every((x) => !x.title.startsWith('새글'))).toBe(true);
    expect(all[0].url).toMatch(/^https:\/\/gwangyang\.go\.kr\/board\.es\?.*list_no=\d+/);
    const only = parseList(fx('board-gwangyang-list.html'), gy);
    expect(only.every((x) => x.title.includes('장학'))).toBe(true);
    expect(only.length).toBeLessThan(all.length);
  });
});

describe('boardSource', () => {
  it('목록 → 상세 본문·포스터·힌트', async () => {
    const calls: string[] = [];
    const f = (async (u: string | URL) => {
      calls.push(String(u));
      const body = String(u).includes('View') ? fx('board-cheongju-view.html') : fx('board-cheongju-list.html');
      return new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }) as typeof fetch;
    const list = await boardSource({ ...cj, maxPages: 1, delayMs: 0, maxAgeDays: undefined }, f).fetch();
    expect(list.length).toBeGreaterThan(0);
    const n = list[0];
    expect(n.sourceName).toBe('청주시');
    expect(n.org).toBe('청주시');
    expect(n.text.length).toBeGreaterThan(50);
    expect(n.text).not.toContain('<');
    expect(n.hint?.category).toBe('지역');
    expect(n.hint?.conditions?.regions?.[0]).toEqual(cj.hintRegion);
    expect(n.postedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    if (n.posterUrl) expect(n.posterUrl).toMatch(/^https:\/\//);
    expect(calls[0]).toContain('pageIndex=1');
  });
  it('오래된 글(maxAgeDays 초과)은 상세를 열지 않음', async () => {
    const calls: string[] = [];
    const f = (async (u: string | URL) => {
      calls.push(String(u));
      const body = String(u).includes('View') ? fx('board-cheongju-view.html') : fx('board-cheongju-list.html');
      return new Response(body, { status: 200 });
    }) as typeof fetch;
    const all = parseList(fx('board-cheongju-list.html'), cj);
    const now = new Date('2026-12-04T00:00:00Z');
    const recent = all.filter((x) => x.date && (now.getTime() - new Date(x.date).getTime()) / 86400000 <= 365);
    expect(recent.length).toBeLessThan(all.length);
    const list = await boardSource({ ...cj, maxPages: 1, delayMs: 0, maxAgeDays: 365 }, f, () => now).fetch();
    expect(list).toHaveLength(recent.length);
    expect(calls.filter((c) => c.includes('View'))).toHaveLength(recent.length);
  });
  it('[#8] 결과·합격·지급 발표 글은 제외', async () => {
    const html = `<table><tbody class="tb">
      <tr><td class="subject"><a href="./v?1">2027 장학생 선발 안내</a></td><td>2026-12-01</td></tr>
      <tr><td class="subject"><a href="./v?2">2026 장학생 선정 결과 발표</a></td><td>2026-12-01</td></tr>
      <tr><td class="subject"><a href="./v?3">장학금 지급 명단 안내</a></td><td>2026-12-01</td></tr>
      <tr><td class="subject"><a href="./v?4">장학생 최종 합격자 공고</a></td><td>2026-12-01</td></tr>
    </tbody></table>`;
    expect(parseList(html, { ...cj, date: undefined }).map((x) => x.title)).toEqual(['2027 장학생 선발 안내']);
  });
  it('[#2] 요청마다 타임아웃 신호', async () => {
    const inits: (RequestInit | undefined)[] = [];
    const f = (async (u: string | URL, init?: RequestInit) => {
      inits.push(init);
      const body = String(u).includes('View') ? fx('board-cheongju-view.html') : fx('board-cheongju-list.html');
      return new Response(body, { status: 200 });
    }) as typeof fetch;
    await boardSource({ ...cj, maxPages: 1, delayMs: 0, maxAgeDays: undefined }, f).fetch();
    expect(inits.length).toBeGreaterThan(1);
    expect(inits.every((i) => i?.signal instanceof AbortSignal)).toBe(true);
  });
  it('목록이 비정상(구조 변경)이면 예외', async () => {
    const f = (async () => new Response('<html><body>점검중</body></html>', { status: 200 })) as typeof fetch;
    await expect(boardSource({ ...cj, maxPages: 1, delayMs: 0 }, f).fetch()).rejects.toThrow(/목록/);
  });
});
