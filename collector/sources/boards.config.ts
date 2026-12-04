import type { Category, RegionRule } from '../../src/shared/types';

export type BoardConfig = {
  name: string;
  listUrl: string;
  item: string; // 목록 한 줄
  title: string; // 줄 안의 제목 링크
  link: string; // 줄 안의 상세 링크(보통 title과 같음)
  date?: string;
  strip?: string; // 제목에서 빼야 할 요소 (새글 아이콘 등)
  content: string; // 상세 페이지 본문
  pageParam: string; // 페이지 번호 파라미터 이름
  keyword: string; // 제목에 이 단어가 있는 글만 (기본 '장학')
  category: Category;
  org: string;
  hintRegion?: RegionRule;
  maxPages: number;
  delayMs: number; // 요청 사이 간격 (robots.txt Crawl-delay 준수)
  maxAgeDays?: number; // 이보다 오래된 글은 열지 않음
};

/**
 * 2026-12-04 확인. robots.txt를 확인해 허용된 곳만 넣었다.
 * 장학 공지가 아닌 글은 상세 페이지를 열지 않는다.
 */
export const BOARDS: BoardConfig[] = [
  {
    name: '청주시',
    org: '청주시',
    // 청주시 공지사항, 제목에 '장학' 검색 (사이트 자체 검색)
    listUrl: 'https://www.cheongju.go.kr/www/selectBbsNttList.do?bbsNo=510&key=280&integrDeptCode=000100101&searchCnd=SJ&searchKrwd=%EC%9E%A5%ED%95%99',
    item: 'tbody.tb > tr',
    title: 'td.subject a',
    link: 'td.subject a',
    date: 'td:last-child',
    content: 'td.board_text_td',
    pageParam: 'pageIndex',
    keyword: '장학',
    category: '지역',
    hintRegion: { sido: '충청북도', sigungu: '청주시', basis: 'either' },
    maxPages: 1,
    delayMs: 1500,
    maxAgeDays: 180,
  },
  {
    name: '광양시',
    org: '광양시',
    // 광양시 공지사항 (사이트 검색이 목록에 반영되지 않아 제목으로 거름)
    listUrl: 'https://gwangyang.go.kr/board.es?mid=a11001000000&bid=0001',
    item: 'tbody.text_center > tr',
    title: 'td.list_tit a',
    link: 'td.list_tit a',
    date: 'td.list_date',
    strip: '.p-icon',
    content: 'td.view_content',
    pageParam: 'nPage',
    keyword: '장학',
    category: '지역',
    hintRegion: { sido: '전라남도', sigungu: '광양시', basis: 'guardian' },
    maxPages: 3,
    delayMs: 10000, // robots.txt: Crawl-delay: 10
    maxAgeDays: 180,
  },
];

/** 수집하지 않는 곳과 이유 (사용자 안내용) */
export const EXCLUDED_BOARDS: { name: string; reason: string }[] = [
  { name: '청주대학교', reason: 'robots.txt가 AI·데이터 수집 봇을 차단하고, 모든 봇에 게시글(Ntt) 페이지를 막아 둠' },
  { name: '충청북도', reason: 'robots.txt가 지정된 검색엔진 외 모든 봇에 사이트 전체를 막아 둠' },
  { name: '전라남도', reason: '2026-12-04 기준 해외 접속이 거부되어 robots.txt 확인과 자동 수집이 불가능' },
];
