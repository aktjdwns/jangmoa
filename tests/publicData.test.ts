import { readFileSync } from 'node:fs';
import { publicDataSource, parseKDate, latestPath } from '../collector/sources/publicData';

const page = JSON.parse(readFileSync('tests/fixtures/publicData.json', 'utf-8'));
const oas = JSON.parse(readFileSync('tests/fixtures/publicData-oas.json', 'utf-8'));

function fakeFetch(calls: string[]) {
  return (async (url: string | URL) => {
    const u = String(url);
    calls.push(u);
    const body = u.includes('infuser.odcloud.kr') ? oas : page;
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
}

describe('publicDataSource', () => {
  it('최신 데이터 주소를 골라 RawNotice로 매핑 (실제 응답 행)', async () => {
    const calls: string[] = [];
    const list = await publicDataSource('KEY', fakeFetch(calls), 0).fetch();
    expect(calls.some((c) => c.includes('/15028252/v1/uddi:new') && c.includes('serviceKey=KEY'))).toBe(true);
    const first = list[0];
    expect(first.title).toBe('대학장학생');
    expect(first.org).toBe('재단법인 한독제석재단');
    expect(first.sourceName).toBe('공공데이터포털(한국장학재단)');
    expect(first.text).toContain('추천필요여부: ○ 각 대학의 후보자 추천');
    expect(first.text).toContain('모집기간: 2026-11-03 ~ 2026-12-14');
    expect(first.hint?.deadline).toBe('2026-12-14');
    expect(first.hint?.category).toBe('국가');
    expect(first.postedAt).toBe('2026-11-03');
    expect(first.sourceUrl).toBe('http://www.handokjeseokfoundation.org');
  });
  it('지자체(출자출연기관) → 지역', async () => {
    const list = await publicDataSource('KEY', fakeFetch([]), 0).fetch();
    expect(list.find((x) => x.title === '다자녀가정 특별지원 장학금')?.hint?.category).toBe('지역');
  });
  it('대학원 전용은 제외 ("일반대학원전문대학원"의 전문대학원은 전문대가 아님)', async () => {
    const titles = (await publicDataSource('KEY', fakeFetch([]), 0).fetch()).map((x) => x.title);
    expect(titles).not.toContain('희망장학생(우수인재장학금)');
    expect(titles).not.toContain('석·박사과정 여성 우수인재 생활비 지원');
    expect(titles).toContain('다자녀가정 특별지원 장학금'); // 학부·대학원 모두 대상
  });
  it('대출·대부 상품은 이름에만 있어도 제외, 대출이자 지원은 유지', async () => {
    const titles = (await publicDataSource('KEY', fakeFetch([]), 0).fetch()).map((x) => x.title);
    expect(titles).not.toContain('학자금대출장기연체자신용회복');
    expect(titles).not.toContain('제대군인대부지원(나라사랑대출)');
    expect(titles).not.toContain('일반 상환 학자금대출');
    expect(titles).toContain('학자금대출이자지원');
    expect(titles).toHaveLength(3);
  });
  it('[#2] 요청마다 타임아웃 신호', async () => {
    const inits: (RequestInit | undefined)[] = [];
    const f = (async (url: string | URL, init?: RequestInit) => {
      inits.push(init);
      const body = String(url).includes('infuser.odcloud.kr') ? oas : page;
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    await publicDataSource('KEY', f, 0).fetch();
    expect(inits.length).toBeGreaterThan(1);
    expect(inits.every((i) => i?.signal instanceof AbortSignal)).toBe(true);
  });
  it('여러 페이지를 모두 읽음', async () => {
    const calls: string[] = [];
    const big = { ...page, totalCount: 250 };
    const f = (async (url: string | URL) => {
      calls.push(String(url));
      const body = String(url).includes('infuser') ? oas : big;
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    await publicDataSource('KEY', f, 0).fetch();
    expect(calls.filter((c) => c.includes('api.odcloud.kr')).length).toBe(3);
  });
  it('인증 실패는 예외', async () => {
    const f = (async (url: string | URL) =>
      String(url).includes('infuser') ? new Response(JSON.stringify(oas)) : new Response('{"code":-401}', { status: 401 })) as typeof fetch;
    await expect(publicDataSource('BAD', f, 0).fetch()).rejects.toThrow(/401/);
  });
});

describe('helpers', () => {
  it('parseKDate', () => {
    expect(parseKDate('2026-12-20')).toBe('2026-12-20');
    expect(parseKDate('2026.12.3')).toBe('2026-12-03');
    expect(parseKDate('20261220')).toBe('2026-12-20');
    expect(parseKDate('')).toBeNull();
    expect(parseKDate('상시')).toBeNull();
  });
  it('latestPath', () => {
    expect(latestPath(oas)).toBe('/15028252/v1/uddi:new');
  });
});
