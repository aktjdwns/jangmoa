import * as cheerio from 'cheerio';
import { parseKDate } from './publicData';
import type { RawNotice, Source } from '../run';
import type { BoardConfig } from './boards.config';

export type { BoardConfig } from './boards.config';
export type ListItem = { title: string; url: string; date: string | null };

const UA = 'Mozilla/5.0 (compatible; jangmoa-collector/1.0; personal scholarship digest)';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const squash = (t: string) => t.replace(/\s+/g, ' ').trim();

function pageUrl(cfg: BoardConfig, page: number): string {
  const u = new URL(cfg.listUrl);
  u.searchParams.set(cfg.pageParam, String(page));
  return u.toString();
}

/** 목록 HTML → 키워드가 든 글 목록 (링크는 절대 URL) */
export function parseList(html: string, cfg: BoardConfig, baseUrl = cfg.listUrl): ListItem[] {
  const $ = cheerio.load(html);
  const out: ListItem[] = [];
  $(cfg.item).each((_, el) => {
    const row = $(el);
    const a = row.find(cfg.title).first();
    if (!a.length) return;
    const t = a.clone();
    if (cfg.strip) t.find(cfg.strip).remove();
    t.find('img').remove();
    const title = squash(t.text());
    const href = row.find(cfg.link).first().attr('href');
    if (!title || !href || href.startsWith('javascript')) return;
    if (cfg.keyword && !title.includes(cfg.keyword)) return;
    if (cfg.keyword && NOT_APPLICATION.test(title)) return; // 장학 글 중 선정 결과·지급 명단 등
    const date = cfg.date ? parseKDate(squash(row.find(cfg.date).first().text())) : null;
    out.push({ title, url: new URL(href, baseUrl).toString(), date });
  });
  return out;
}

/** 상세 HTML → 본문 텍스트와 첫 이미지 */
export function parseDetail(html: string, cfg: BoardConfig, baseUrl: string): { text: string; posterUrl: string | null } {
  const $ = cheerio.load(html);
  const box = $(cfg.content).first();
  const scope = box.length ? box : $('body');
  scope.find('script, style').remove();
  scope.find('br').replaceWith('\n');
  scope.find('p, div, li, tr').each((_, el) => { $(el).append('\n'); });
  const text = scope.text().split('\n').map(squash).filter(Boolean).join('\n');
  const src = scope.find('img').filter((_, el) => {
    const s = $(el).attr('src') ?? '';
    return !!s && !/icon|ico_|btn|blank|\.gif$/i.test(s);
  }).first().attr('src');
  return { text, posterUrl: src ? new URL(src, baseUrl).toString() : null };
}

const TIMEOUT_MS = 20_000;
const NOT_APPLICATION = /결과|합격|발표|지급|명단|선정자/;

async function getHtml(fetchFn: typeof fetch, url: string): Promise<string> {
  const res = await fetchFn(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.text();
}

export function boardSource(cfg: BoardConfig, fetchFn: typeof fetch = fetch, now: () => Date = () => new Date()): Source {
  return {
    name: cfg.name,
    async fetch(): Promise<RawNotice[]> {
      const items: ListItem[] = [];
      for (let page = 1; page <= cfg.maxPages; page++) {
        if (page > 1) await sleep(cfg.delayMs);
        const url = pageUrl(cfg, page);
        const html = await getHtml(fetchFn, url);
        const $ = cheerio.load(html);
        if (page === 1 && $(cfg.item).length === 0) {
          throw new Error(`${cfg.name} 게시판 목록을 찾지 못했어요 (사이트 구조가 바뀌었을 수 있어요)`);
        }
        items.push(...parseList(html, cfg, url));
      }
      const seen = new Set<string>();
      const out: RawNotice[] = [];
      const tooOld = (d: string | null) =>
        !!cfg.maxAgeDays && !!d && (now().getTime() - new Date(d).getTime()) / 86400000 > cfg.maxAgeDays;
      for (const it of items) {
        if (seen.has(it.url) || tooOld(it.date)) continue;
        seen.add(it.url);
        await sleep(cfg.delayMs);
        const d = parseDetail(await getHtml(fetchFn, it.url), cfg, it.url);
        out.push({
          sourceName: cfg.name,
          sourceUrl: it.url,
          title: it.title,
          org: cfg.org,
          text: d.text,
          posterUrl: d.posterUrl,
          postedAt: it.date,
          hint: { category: cfg.category, ...(cfg.hintRegion ? { conditions: { regions: [cfg.hintRegion] } } : {}) },
        });
      }
      return out;
    },
  };
}
