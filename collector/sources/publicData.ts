import type { Category } from '../../src/shared/types';
import type { RawNotice, Source } from '../run';

/**
 * 공공데이터포털 "한국장학재단_학자금지원정보(대학생)" (data.go.kr/data/15028252)
 * 파일데이터를 odcloud 자동 API로 읽는다. 매월 새 데이터 주소(uddi)가 생기므로
 * 명세(OAS)에서 날짜가 가장 최신인 주소를 고른다.
 */
const OAS_URL = 'https://infuser.odcloud.kr/oas/docs?namespace=15028252/v1';
const API_BASE = 'https://api.odcloud.kr/api';
const DATASET_PAGE = 'https://www.data.go.kr/data/15028252/fileData.do';
const PER_PAGE = 100;

type Row = Record<string, unknown>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());

/** '2026-12-20' / '2026.12.3' / '20261220' → 'YYYY-MM-DD' */
export function parseKDate(v: unknown): string | null {
  const t = s(v);
  let m = t.match(/(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/);
  if (!m) m = t.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

/** OAS 명세에서 summary 끝의 YYYYMMDD가 가장 큰 경로 */
export function latestPath(oas: { paths?: Record<string, { get?: { summary?: string } }> }): string {
  let best = '';
  let bestDate = '';
  for (const [path, op] of Object.entries(oas.paths ?? {})) {
    const d = op.get?.summary?.match(/(\d{8})\s*$/)?.[1] ?? '';
    if (d > bestDate) { bestDate = d; best = path; }
  }
  if (!best) {
    const all = Object.keys(oas.paths ?? {});
    if (!all.length) throw new Error('공공데이터 명세에 데이터 주소가 없어요');
    best = all[all.length - 1];
  }
  return best;
}

function category(orgType: string): Category {
  if (/지자체|시청|도청|군청|구청/.test(orgType)) return '지역';
  if (/대학/.test(orgType)) return '교내';
  return '국가';
}

/** 대학원·고교 전용이면 제외 (학부생 대상이 하나라도 보이면 유지) */
function forUndergrad(r: Row): boolean {
  const t = s(r['대학구분']);
  // 실제 값은 구분자 없이 붙어 옴 (예: "일반대학원전문대학원"). 전문대학원은 전문대가 아니다.
  if (/4년제|전문대(?!학원)|학부|대학생|제한없음|해당없음|학점은행/.test(t) || t === '') return true;
  return !/대학원|고등|고교/.test(t);
}

/** 대출·대부 상품 제외. 이름에만 '대출'이 있는 경우도 (예: 나라사랑대출). 단 대출 '이자 지원'은 혜택이라 유지 */
function isLoan(r: Row): boolean {
  const name = s(r['상품명']);
  if (/이자\s*지원/.test(name)) return false;
  return /대출|대부/.test(name + s(r['학자금유형구분']) + s(r['상품구분']));
}

function url(v: unknown): string {
  const t = s(v);
  if (!t) return DATASET_PAGE;
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t.replace(/^\/+/, '')}`;
}

const LABELS: [string, string][] = [
  ['운영기관구분', '운영기관구분'], ['상품구분', '상품구분'], ['학자금유형구분', '학자금유형'],
  ['대학구분', '대학구분'], ['학년구분', '학년'], ['학과구분', '학과'],
  ['성적기준 상세내용', '성적기준'], ['소득기준 상세내용', '소득기준'], ['지원내역 상세내용', '지원내역'],
  ['특정자격 상세내용', '특정자격'], ['지역거주여부 상세내용', '지역거주여부'], ['선발방법 상세내용', '선발방법'],
  ['선발인원 상세내용', '선발인원'], ['자격제한 상세내용', '자격제한'], ['추천필요여부 상세내용', '추천필요여부'],
  ['제출서류 상세내용', '제출서류'],
];

function toNotice(r: Row): RawNotice {
  const start = s(r['모집시작일']);
  const end = s(r['모집종료일']);
  const lines = LABELS.map(([k, label]) => (s(r[k]) ? `${label}: ${s(r[k])}` : '')).filter(Boolean);
  if (start || end) lines.push(`모집기간: ${start || '?'} ~ ${end || '?'}`);
  return {
    sourceName: '공공데이터포털(한국장학재단)',
    sourceUrl: url(r['홈페이지 주소']),
    title: s(r['상품명']),
    org: s(r['운영기관명']),
    text: lines.join('\n'),
    posterUrl: null,
    postedAt: parseKDate(start),
    hint: { deadline: parseKDate(end), category: category(s(r['운영기관구분'])) },
  };
}

export function publicDataSource(serviceKey: string, fetchFn: typeof fetch = fetch, delayMs = 1000): Source {
  return {
    name: '공공데이터포털',
    async fetch(): Promise<RawNotice[]> {
      const oasRes = await fetchFn(OAS_URL, { signal: AbortSignal.timeout(20_000) });
      if (!oasRes.ok) throw new Error(`공공데이터 명세 읽기 실패 (HTTP ${oasRes.status})`);
      const path = latestPath(await oasRes.json());

      const rows: Row[] = [];
      for (let page = 1; ; page++) {
        if (page > 1) await sleep(delayMs);
        const u = `${API_BASE}${path}?page=${page}&perPage=${PER_PAGE}&serviceKey=${encodeURIComponent(serviceKey)}`;
        const res = await fetchFn(u, { signal: AbortSignal.timeout(20_000) });
        if (!res.ok) throw new Error(`공공데이터 API 오류 (HTTP ${res.status}) — 인증키를 확인하세요`);
        const body = (await res.json()) as { data?: Row[]; totalCount?: number };
        const data = body.data ?? [];
        rows.push(...data);
        const total = body.totalCount ?? 0;
        if (data.length === 0 || page * PER_PAGE >= total || page >= 50) break;
      }
      return rows.filter((r) => s(r['상품명']) && forUndergrad(r) && !isLoan(r)).map(toNotice);
    },
  };
}
