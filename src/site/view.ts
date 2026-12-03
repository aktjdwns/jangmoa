import type { Category, Eligibility } from '../shared/types';

export const ELIG_COLORS: Record<Eligibility, { text: string; bg: string }> = {
  '지원 가능': { text: '#1E6B3A', bg: '#E6F4EA' },
  '확인 필요': { text: '#7A4B00', bg: '#FFF1D6' },
  '해당 없음': { text: '#5E5E5E', bg: '#EEEEEE' },
};

export const CAT_COLORS: Record<Category, string> = {
  '교내': '#1E2B4A',
  '국가': '#2D5B87',
  '지역': '#355E45',
  '분야': '#7A4128',
};

export type Tab = '전체' | '교내' | '국가' | '지역' | '내 분야';
export const TABS: Tab[] = ['전체', '교내', '국가', '지역', '내 분야'];

const kstParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** ISO 시각 → 'YYYY.MM.DD HH:mm' (한국 시간) */
export function formatKst(iso: string): string {
  const parts = Object.fromEntries(kstParts.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return `${parts.year}.${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
}

/** 'YYYY-MM-DD' → 'MM.DD' */
export function shortDate(ymd: string | null): string {
  if (!ymd) return '상시';
  const [, m, d] = ymd.split('-');
  return `${m}.${d}`;
}
