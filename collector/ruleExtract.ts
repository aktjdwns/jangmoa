import type { Conditions, RegionRule, Scholarship } from '../src/shared/types';
import { base, extraRequirements } from './extract';
import type { RawNotice } from './run';

/**
 * AI 없이(무료) 공고를 정리한다. ANTHROPIC_API_KEY가 없을 때 쓰인다.
 * - 공공데이터: '항목: 값' 줄에서 금액·인원·서류·학년·소득·지역을 규칙으로 뽑고, 나머지 자격은 확인 필요로
 * - 게시판 글: 금액·인원·마감만 뽑고 자격은 '공고 전체' 확인 필요
 * 확신 없는 건 conditions에 넣지 않는다 (틀리면 맞는 장학금이 '해당 없음'으로 숨겨지므로).
 */

const NOT_APPLICATION = /결과|합격|발표|지급\s*명단|명단|선정자/;
const NONE = /^(없음|해당\s*없음|제한\s*없음|-)$/;

/** 글머리(○ ※)와 '※ 자세한 사항…' 꼬리를 떼어 낸 값. 비면 '' */
function clean(v: string): string {
  return v.replace(/※[^○]*$/, '').replace(/^[\s○●·\-]+/, '').replace(/○/g, ' / ').replace(/\s+/g, ' ').trim();
}
const isNone = (v: string) => !v || NONE.test(v);
const unknown = (v: string) => /기관\s*확인\s*필요|첨부파일|홈페이지\s*참고/.test(v);

function fields(text: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const x = line.match(/^\s*([^:：]{1,12})[:：]\s*(.*)$/);
    if (x) m.set(x[1].trim(), x[2].trim());
  }
  return m;
}

function amountWon(t: string): number | null {
  const man = t.match(/(\d[\d,]*(?:\.\d+)?)\s*만\s*원/);
  if (man) return Math.round(Number(man[1].replace(/,/g, '')) * 10000);
  const won = t.match(/(\d{1,3}(?:,\d{3})+|\d{5,})\s*원/);
  const v = won ? Number(won[1].replace(/,/g, '')) : 0;
  return v >= 100000 ? v : null; // 시급·교통비 같은 작은 금액은 장학금액으로 보지 않음
}

function count(t: string): number | null {
  const n = t.match(/(\d+)\s*명/);
  const v = n ? Number(n[1]) : 0;
  return v > 0 ? v : null;
}

function docsOf(raw: string): string[] {
  return raw
    .replace(/※.*$/, '')
    .split(/○|,|·(?=\s)/)
    .map((d) => d.replace(/\s*(각\s*)?\d+\s*부\s*$/, '').trim())
    .filter((d) => d && !isNone(d) && !unknown(d))
    .slice(0, 15);
}

function docsLoad(docs: string[]): Scholarship['docsLoad'] {
  if (!docs.length) return null;
  if (docs.length >= 5 || docs.some((d) => /자기소개|추천서|포트폴리오|계획서|에세이/.test(d))) return 'high';
  return docs.length >= 3 ? 'mid' : 'low';
}

/** 학년구분('대학신입생', '대학2학기'…) → 학년. 전 학년이면 undefined */
function years(t: string): number[] | undefined {
  if (!t || /제한없음|해당없음/.test(t)) return undefined;
  const ys = new Set<number>();
  if (/신입생/.test(t.replace(/석사신입생/g, ''))) ys.add(1);
  for (const m of t.matchAll(/대학(\d+)학기(이상)?/g)) {
    const sem = Number(m[1]);
    const y = Math.min(4, Math.ceil(sem / 2));
    ys.add(y);
    if (m[2]) for (let k = y + 1; k <= 4; k++) ys.add(k);
  }
  if (!ys.size) return undefined;
  const list = [...ys].sort();
  return list.length >= 4 ? undefined : list;
}

const SIDO = /(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청북|충북|충청남|충남|전라북|전북|전라남|전남|경상북|경북|경상남|경남|제주)(특별자치시|특별자치도|특별시|광역시|자치도|도)?/;

function sidoOf(t: string): string | null {
  const m = t.replace(/\s+/g, '').match(SIDO);
  return m ? m[0] : null;
}

function sigunguOf(t: string, sido: string | null): string | undefined {
  const rest = sido ? t.replace(/\s+/g, '').replace(sido, ' ') : t;
  const m = rest.match(/([가-힣]{1,4}?(시|군|구))(?=에|의|관내|내|\s|$|\(|,)/);
  if (!m || /^(광역|특별|자치)/.test(m[1])) return undefined;
  return m[1];
}

function basisOf(t: string): RegionRule['basis'] {
  const guardian = /보호자|부모|부\s*또는\s*모|직계존속|세대주/.test(t);
  const student = /본인|학생|자녀가|청소년/.test(t.replace(/학생\s*본인\s*또는\s*보호자/g, '본인 보호자'));
  if (guardian && !student) return 'guardian';
  if (student && !guardian) return 'student';
  return 'either';
}

function tagsOf(...parts: string[]): string[] {
  const t = parts.join(' ');
  const tags = new Set<string>();
  const add = (re: RegExp, tag: string) => { if (re.test(t)) tags.add(tag); };
  add(/지역연고|지역인재/, '지역인재');
  add(/소득구분|저소득|기초생활|차상위|가정형편/, '저소득');
  add(/성적우수/, '성적우수');
  add(/특기자|예체능|체육|예술|음악|미술/, '예체능');
  add(/장애/, '장애인');
  add(/미디어|영상|방송|언론|광고|신문/, '미디어');
  add(/공학|이공|자연계열|과학기술|IT|소프트웨어/, '이공계');
  add(/의약|간호|의대|약대/, '의약');
  add(/다문화|탈북|북한/, '다문화');
  return [...tags];
}

/** 게시판 본문의 '~ 12. 20.' 같은 마감일 */
function deadlineFromText(text: string, postedAt: string | null): string | null {
  const m = text.match(/~\s*(?:(\d{4})\s*[.\-년]\s*)?(\d{1,2})\s*[.\-월]\s*(\d{1,2})/);
  if (!m) return null;
  const baseYear = Number(m[1] ?? text.match(/(20\d{2})\s*[.\-년]/)?.[1] ?? postedAt?.slice(0, 4) ?? new Date().getFullYear());
  let d = `${baseYear}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if (!m[1] && postedAt && d < postedAt) d = `${baseYear + 1}${d.slice(4)}`;
  return d;
}

export async function ruleExtract(r: RawNotice): Promise<Scholarship | null> {
  if (NOT_APPLICATION.test(r.title)) return null;
  const s = base(r);
  const f = fields(r.text);
  const isPublicData = f.has('지원내역') || f.has('모집기간');
  const conditions: Conditions = {};
  const uncertain: string[] = [];

  if (isPublicData) {
    const amount = clean(f.get('지원내역') ?? '');
    s.amountText = unknown(amount) ? '' : amount;
    s.amountWon = amountWon(s.amountText);
    s.selectCount = count(f.get('선발인원') ?? '');
    s.docs = docsOf(f.get('제출서류') ?? '');
    s.docsLoad = docsLoad(s.docs);
    const how = clean(f.get('선발방법') ?? '');
    s.howToApply = isNone(how) || unknown(how) ? '자세한 신청 방법은 원문 링크에서 확인하세요.' : how;
    if (/중복/.test(f.get('자격제한') ?? '')) s.stackable = false;

    const ys = years(f.get('학년') ?? '');
    if (ys) conditions.years = ys;

    const gpa = clean(f.get('성적기준') ?? '');
    // "2.5/ 4.5점 이상"의 4.5는 만점. 4.3 만점·백분위·신입생/재학생 구분은 규칙으로 확신할 수 없음
    const g = gpa.match(/([0-4]\.\d{1,2})\s*(?:\/\s*(4\.[35])\s*)?(?:점\s*)?(?:만점\s*)?이상/);
    const scale43 = g?.[2] === '4.3' || /4\.3\s*만점/.test(gpa) && !/4\.5/.test(gpa);
    const split = /신입생/.test(gpa) && /재학생/.test(gpa);
    if (g && !scale43 && !split && !/백분위|100점/.test(gpa)) conditions.minGpa = Number(g[1]);
    else if (!isNone(gpa)) uncertain.push(`성적기준: ${gpa}`);

    const income = clean(f.get('소득기준') ?? '');
    const b = income.match(/(\d{1,2})\s*구간\s*이하/) ?? income.match(/(\d{1,2})\s*분위\s*이하/);
    if (b) conditions.maxIncomeBracket = Number(b[1]);
    else if (!isNone(income)) uncertain.push(`소득기준: ${income}`);

    const region = clean(f.get('지역거주여부') ?? '');
    if (!isNone(region)) {
      const sido = sidoOf(region) ?? sidoOf(r.org);
      const sigungu = sigunguOf(region, sidoOf(region)) ?? (sido ? sigunguOf(r.org.replace(sido, ''), null) : undefined);
      if (sido && !unknown(region)) conditions.regions = [{ sido, ...(sigungu ? { sigungu } : {}), basis: basisOf(region) }];
      else uncertain.push(`지역거주여부: ${region}`);
    }

    const major = f.get('학과') ?? '';
    if (/특정학과/.test(major) || (major && !/제한없음|해당없음/.test(major) && !/공학계열교육계열사회계열예체능계열의약계열인문계열자연계열/.test(major))) {
      uncertain.push(`학과: ${major.replace(/계열(?=.)/g, '계열, ').replace(/,?\s*특정학과/, ', 특정학과').replace(/^,\s*/, '').trim()}`);
    }
    for (const x of extraRequirements(r.text)) uncertain.push(clean(x.replace(/^([^:]+):\s*/, '$1: ')) || x);
    const restricted = major && !/제한없음|해당없음/.test(major) && !/공학계열교육계열사회계열예체능계열의약계열인문계열자연계열/.test(major);
    s.tags = tagsOf(r.title, f.get('학자금유형') ?? '', restricted ? major : '', f.get('특정자격') ?? '');
  } else {
    s.amountWon = amountWon(r.text);
    const am = r.text.match(/[^\n]{0,20}\d[\d,]*\s*만\s*원[^\n]{0,10}/);
    s.amountText = am ? am[0].replace(/^[\s\d.]*[^:：]*[:：]\s*/, '').trim() : '';
    s.selectCount = count(r.text.match(/선발\s*(인원|규모)?[^\n]{0,15}/)?.[0] ?? '') ?? count(r.text.match(/\d+\s*명\s*(내외|이내)?\s*선발/)?.[0] ?? '');
    s.deadline = deadlineFromText(r.text, r.postedAt);
    s.howToApply = '자세한 내용은 원문 공고를 확인하세요.';
    s.tags = tagsOf(r.title);
    uncertain.push('공고 전체');
  }

  s.uncertain = [...new Set(uncertain)];
  const { conditions: hintCond, ...hint } = r.hint ?? {};
  if (hintCond?.regions?.length && !conditions.regions?.length) conditions.regions = hintCond.regions;
  return { ...s, ...Object.fromEntries(Object.entries(hint).filter(([, v]) => v !== undefined && v !== null)), conditions };
}
