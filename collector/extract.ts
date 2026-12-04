import type { Category, Conditions, RegionRule, Scholarship } from '../src/shared/types';
import type { RawNotice } from './run';

export type LlmClient = { complete(prompt: string): Promise<string> };

const CATEGORIES: Category[] = ['교내', '국가', '지역', '분야'];
const MAX_TEXT = 12000;

export function buildPrompt(r: RawNotice): string {
  return `다음은 장학금 공고문입니다. 공고문에 적힌 내용만 근거로 아래 JSON 하나로만 답하세요. 설명은 쓰지 마세요.

{
  "isApplicationNotice": boolean, // 지금 신청을 받는 장학생 모집 공고면 true. 선정 결과·합격자·지급 명단·설명회 등은 false
  "category": "교내" | "국가" | "지역" | "분야",   // 대학 자체=교내, 정부·한국장학재단=국가, 시·도·군=지역, 특정 전공·분야 재단=분야
  "tags": string[],              // 분야어: 미디어, 영상, 언론, 방송, 광고, 이공계, 예체능, 지역인재, 저소득 등
  "amountText": string,          // 공고에 적힌 금액 표현 그대로 (예: "200만원", "등록금 전액", "소득분위별 차등")
  "amountWon": number | null,    // 1인당 원 단위 숫자. 숫자로 정할 수 없으면 null
  "deadline": "YYYY-MM-DD" | null, // 신청 마감일. 상시 모집이거나 모르면 null
  "selectCount": number | null,  // 선발 인원
  "docs": string[],              // 제출 서류 이름
  "docsLoad": "low" | "mid" | "high" | null, // 서류 1~2개=low, 3~4개=mid, 자기소개서·추천서·포트폴리오 포함 또는 5개 이상=high
  "stackable": boolean | null,   // 다른 장학금과 중복 수혜 가능 여부. 언급 없으면 null
  "conditions": {
    "schools"?: string[], "majorKeywords"?: string[], "years"?: number[],
    "minGpa"?: number,            // 4.5 만점 기준으로 환산하지 말고 공고 숫자 그대로
    "maxIncomeBracket"?: number,  // 학자금 지원구간(소득분위) 상한
    "regions"?: [{ "sido": "전라남도", "sigungu"?: "광양시", "basis": "student" | "guardian" | "either" }]
                                  // student=본인 주민등록, guardian=부모·보호자 주소, either=둘 중 하나
  },
  "howToApply": string,          // 신청 방법 한두 문장
  "uncertain": string[]          // 확신할 수 없는 조건을 한국어로. 확신 없는 조건은 conditions에 넣지 말고 여기에 적으세요.
}

위 틀에 맞지 않는 자격(예: 다문화가정, 보훈대상, 특정 학교장 추천, 봉사시간, 특정 직업의 자녀)은 conditions에 억지로 넣지 말고 반드시 uncertain에 적으세요.
시·도 이름은 정식 명칭으로 쓰세요 (예: 충청북도, 전라남도, 서울특별시).

제목: ${r.title}
기관: ${r.org}
출처: ${r.sourceName}
게시일: ${r.postedAt ?? '모름'}

공고문:
${r.text.slice(0, MAX_TEXT)}`;
}

/** 응답에서 첫 JSON 객체를 찾아 파싱. 실패하면 null */
export function parseJsonLoose(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const v = JSON.parse(text.slice(start, end + 1));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : []);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const date = (v: unknown): string | null => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

function cleanConditions(v: unknown): Conditions {
  if (!v || typeof v !== 'object') return {};
  const c = v as Record<string, unknown>;
  const out: Conditions = {};
  const schools = strArr(c.schools); if (schools.length) out.schools = schools;
  const majors = strArr(c.majorKeywords); if (majors.length) out.majorKeywords = majors;
  if (Array.isArray(c.years)) { const y = c.years.filter((x): x is number => typeof x === 'number'); if (y.length) out.years = y; }
  if (num(c.minGpa) !== null) out.minGpa = num(c.minGpa)!;
  if (num(c.maxIncomeBracket) !== null) out.maxIncomeBracket = num(c.maxIncomeBracket)!;
  if (Array.isArray(c.regions)) {
    const regions: RegionRule[] = [];
    for (const r of c.regions) {
      if (!r || typeof r !== 'object') continue;
      const x = r as Record<string, unknown>;
      if (typeof x.sido !== 'string' || !x.sido) continue;
      const basis = x.basis === 'student' || x.basis === 'guardian' || x.basis === 'either' ? x.basis : 'either';
      regions.push({ sido: x.sido, ...(typeof x.sigungu === 'string' && x.sigungu ? { sigungu: x.sigungu } : {}), basis });
    }
    if (regions.length) out.regions = regions;
  }
  return out;
}

const EXTRA_LINES = ['특정자격', '자격제한', '추천필요여부'];
const NONE = /^(없음|해당\s*없음|제한\s*없음|-|\s*)$/;

/** 공공데이터의 '특정자격:' 같은 줄에 값이 있는데 AI가 uncertain을 비웠으면 확인 필요 항목을 채운다 */
function extraRequirements(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([^:：]+)[:：]\s*(.*)$/);
    if (!m || !EXTRA_LINES.includes(m[1].trim())) continue;
    const v = m[2].trim();
    if (!NONE.test(v)) out.push(`${m[1].trim()}: ${v}`);
  }
  return out;
}

function base(r: RawNotice): Scholarship {
  return {
    id: '', dedupeKey: '', title: r.title, org: r.org, category: '국가', tags: [],
    amountText: '', amountWon: null, deadline: null, selectCount: null, docs: [], docsLoad: null, stackable: null,
    conditions: {}, uncertain: [], howToApply: '', posterUrl: r.posterUrl, sourceUrl: r.sourceUrl, sourceName: r.sourceName,
    firstSeenAt: new Date().toISOString(),
  };
}

/**
 * 공고문을 한 번 읽어 Scholarship 필드를 뽑는다.
 * - API 호출 실패(네트워크·한도·키 오류)는 예외 → 저장하지 않고 다음 실행에 재시도
 * - 응답을 해석할 수 없으면(거절 포함) '공고 전체' 확인 필요로 저장
 * - 신청 공고가 아니면 null
 */
export function makeExtract(client: LlmClient) {
  return async (r: RawNotice): Promise<Scholarship | null> => {
    const s = base(r);
    const j = parseJsonLoose(await client.complete(buildPrompt(r)));
    if (!j) {
      return { ...s, ...r.hint, uncertain: ['공고 전체'], category: r.hint?.category ?? '국가' };
    }
    if (j.isApplicationNotice === false) return null;
    const docsLoad = j.docsLoad === 'low' || j.docsLoad === 'mid' || j.docsLoad === 'high' ? j.docsLoad : null;
    const extracted: Scholarship = {
      ...s,
      category: CATEGORIES.includes(j.category as Category) ? (j.category as Category) : '국가',
      tags: strArr(j.tags),
      amountText: typeof j.amountText === 'string' ? j.amountText : '',
      amountWon: num(j.amountWon),
      deadline: date(j.deadline),
      selectCount: num(j.selectCount),
      docs: strArr(j.docs),
      docsLoad,
      stackable: typeof j.stackable === 'boolean' ? j.stackable : null,
      conditions: cleanConditions(j.conditions),
      howToApply: typeof j.howToApply === 'string' ? j.howToApply : '',
      uncertain: strArr(j.uncertain),
    };
    if (!extracted.uncertain.length) extracted.uncertain = extraRequirements(r.text);
    const { conditions: hintCond, ...hint } = r.hint ?? {};
    const conditions = { ...extracted.conditions };
    if (hintCond?.regions?.length && !conditions.regions?.length) conditions.regions = hintCond.regions;
    return { ...extracted, ...hint, conditions };
  };
}
