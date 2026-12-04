import { readFileSync } from 'node:fs';
import { ruleExtract } from '../collector/ruleExtract';
import type { RawNotice } from '../collector/run';
import { publicDataSource } from '../collector/sources/publicData';

const page = JSON.parse(readFileSync('tests/fixtures/publicData.json', 'utf-8'));
const oas = JSON.parse(readFileSync('tests/fixtures/publicData-oas.json', 'utf-8'));
const f = (async (url: string | URL) =>
  new Response(JSON.stringify(String(url).includes('infuser') ? oas : page), { status: 200 })) as typeof fetch;

async function notices() {
  const list = await publicDataSource('KEY', f, 0).fetch();
  const by = (t: string) => list.find((x) => x.title === t)!;
  return { handok: by('대학장학생'), wonju: by('다자녀가정 특별지원 장학금'), yongin: by('학자금대출이자지원') };
}

describe('ruleExtract — AI 없이 공공데이터 정리 (실제 응답 행)', () => {
  it('금액·인원·서류·학년·마감·분류', async () => {
    const { handok } = await notices();
    const s = (await ruleExtract(handok))!;
    expect(s.title).toBe('대학장학생');
    expect(s.category).toBe('국가');
    expect(s.deadline).toBe('2026-12-14');
    expect(s.amountText).toContain('등록금 전액');
    expect(s.amountWon).toBeNull();
    expect(s.selectCount).toBe(2);
    expect(s.docs[0]).toBe('자기소개서');
    expect(s.docs).toContain('장학생 추천서');
    expect(s.docsLoad).toBe('high'); // 자기소개서·추천서
    expect(s.conditions.years).toEqual([3]); // 대학6학기
    expect(s.sourceUrl).toBe('http://www.handokjeseokfoundation.org');
  });

  it('틀에 안 맞는 자격(특정자격·추천·특정학과)은 확인 필요로', async () => {
    const { handok } = await notices();
    const u = (await ruleExtract(handok))!.uncertain.join(' / ');
    expect(u).toContain('의대');
    expect(u).toContain('각 대학의 후보자 추천');
    expect(u).toContain('특정학과');
  });

  it('보호자 거주 지역 → 지역 조건 (시·도는 기관명에서)', async () => {
    const { wonju } = await notices();
    const s = (await ruleExtract(wonju))!;
    expect(s.category).toBe('지역');
    expect(s.amountWon).toBe(1000000);
    expect(s.selectCount).toBeNull(); // "00명"
    expect(s.docsLoad).toBe('mid');
    expect(s.conditions.regions).toEqual([{ sido: '강원도', sigungu: '원주시', basis: 'guardian' }]);
    expect(s.conditions.years).toBeUndefined(); // 전 학년
  });

  it('시·도를 알 수 없는 지역 조건은 확인 필요로, 중복 수혜 제한은 stackable=false', async () => {
    const { yongin } = await notices();
    const s = (await ruleExtract(yongin))!;
    expect(s.conditions.regions).toBeUndefined();
    expect(s.uncertain.join(' ')).toContain('용인시');
    expect(s.stackable).toBe(false);
    expect(s.amountText).toBe('2026년도 발생이자 전액');
    expect(s.tags).toContain('지역인재');
  });
});

describe('ruleExtract — 게시판 글', () => {
  const board: RawNotice = {
    sourceName: '청주시', sourceUrl: 'https://cheongju.go.kr/v?1', title: '2027 청주시 인재육성 장학생 선발 안내', org: '청주시',
    text: '1. 지원금액: 1인당 100만원\n2. 선발인원: 30명\n3. 접수기간: 2026. 12. 1.(화) ~ 12. 20.(일)\n4. 자격: 청주시 거주 대학생',
    posterUrl: null, postedAt: '2026-11-28',
    hint: { category: '지역', conditions: { regions: [{ sido: '충청북도', sigungu: '청주시', basis: 'either' }] } },
  };

  it('본문에서 금액·인원·마감을 뽑고, 자격은 공고 전체 확인 필요', async () => {
    const s = (await ruleExtract(board))!;
    expect(s.amountWon).toBe(1000000);
    expect(s.selectCount).toBe(30);
    expect(s.deadline).toBe('2026-12-20');
    expect(s.uncertain).toEqual(['공고 전체']);
    expect(s.category).toBe('지역');
    expect(s.conditions.regions?.[0].sido).toBe('충청북도');
  });

  it('연말을 넘기는 마감은 다음 해로', async () => {
    const s = (await ruleExtract({ ...board, text: '접수기간: 2026. 12. 21. ~ 1. 9.', postedAt: '2026-12-15' }))!;
    expect(s.deadline).toBe('2027-01-09');
  });

  it('선정 결과·지급 명단 글은 null', async () => {
    expect(await ruleExtract({ ...board, title: '2026 장학생 선정 결과 발표' })).toBeNull();
  });
});

describe('ruleExtract — 실제 값에서 나온 함정들', () => {
  const pd = (lines: string): RawNotice => ({
    sourceName: '공공데이터포털(한국장학재단)', sourceUrl: 'https://x', title: '테스트 장학금', org: '테스트재단',
    text: `지원내역: ○ 100만원\n${lines}`, posterUrl: null, postedAt: null,
  });
  it('학과가 전 계열이면 분야 태그를 붙이지 않음', async () => {
    const s = (await ruleExtract(pd('학과: 공학계열교육계열사회계열예체능계열의약계열인문계열자연계열제한없음')))!;
    expect(s.tags).toEqual([]);
  });
  it('일부 계열만이면 태그', async () => {
    const s = (await ruleExtract(pd('학과: 공학계열자연계열')))!;
    expect(s.tags).toContain('이공계');
  });
  it('소수점 만원 금액', async () => {
    const s = (await ruleExtract({ ...pd(''), text: "지원내역: ○ ('26년) 멘토 활동지원금 45.3만 원 (월 30000원 교통비)" }))!;
    expect(s.amountWon).toBe(453000);
  });
  it('시급 같은 작은 원 단위는 금액으로 보지 않음', async () => {
    const s = (await ruleExtract({ ...pd(''), text: '지원내역: ○ 교내근로 10320원' }))!;
    expect(s.amountWon).toBeNull();
  });
  it('성적 "2.5/ 4.5점 이상" → 2.5 (만점 숫자가 아님)', async () => {
    const s = (await ruleExtract(pd('성적기준: ○ 직전학기 성적이 2.5/ 4.5점 이상')))!;
    expect(s.conditions.minGpa).toBe(2.5);
  });
  it('4.3 만점 기준이면 확인 필요로', async () => {
    const s = (await ruleExtract(pd('성적기준: ○ 학점 4.0/4.3 이상')))!;
    expect(s.conditions.minGpa).toBeUndefined();
    expect(s.uncertain.join(' ')).toContain('4.3');
  });
  it('신입생은 성적 무관 + 재학생만 성적 기준이면 확인 필요로', async () => {
    const s = (await ruleExtract(pd('성적기준: ○ (신입생) 성적에 관계없이 전원 지급○ (재학생) 직전학년 성적이 2.5/ 4.5점 이상')))!;
    expect(s.conditions.minGpa).toBeUndefined();
    expect(s.uncertain.join(' ')).toContain('재학생');
  });
});
