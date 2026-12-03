const kstFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** now 시각의 한국 날짜를 YYYY-MM-DD로 */
export function kstDate(now: Date): string {
  return kstFormatter.format(now);
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dateToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** 마감까지 남은 일수(한국 날짜 기준). 마감 없으면 null */
export function dday(deadline: string | null, now: Date): number | null {
  if (!deadline) return null;
  return Math.round((dateToUtcMs(deadline) - dateToUtcMs(kstDate(now))) / DAY_MS);
}

export function ddayLabel(d: number | null): string {
  if (d === null) return '상시';
  if (d < 0) return '마감';
  if (d === 0) return 'D-DAY';
  return `D-${d}`;
}

export function isUrgent(d: number | null): boolean {
  return d !== null && d >= 0 && d <= 3;
}

const NEW_MS = 72 * 60 * 60 * 1000;

export function isNew(firstSeenAt: string, now: Date): boolean {
  const age = now.getTime() - new Date(firstSeenAt).getTime();
  return age >= 0 && age <= NEW_MS;
}
