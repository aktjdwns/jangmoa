/**
 * 수집 실행 진입점: GitHub Actions가 하루 2번 `npx tsx collector/main.ts`로 실행한다.
 * 필요한 환경변수(GitHub Secrets): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATA_GO_KR_KEY
 * 선택: ANTHROPIC_API_KEY — 있으면 AI가 공고를 정리하고, 없으면 무료 규칙 정리(ruleExtract)로 돌아간다.
 */
import { claudeClient } from './claude';
import { makeExtract } from './extract';
import { run, type RunLog, type Source } from './run';
import { boardSource } from './sources/board';
import { BOARDS } from './sources/boards.config';
import { publicDataSource } from './sources/publicData';
import { ruleExtract } from './ruleExtract';
import { makeStore } from './store';

function need(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`환경변수 ${name} 가 없어요. GitHub › Settings › Secrets and variables › Actions 에 등록하세요 (docs/SETUP.md).`);
    process.exit(1);
  }
  return v;
}

async function main() {
  const store = makeStore(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'));
  const useAi = Boolean(process.env.ANTHROPIC_API_KEY);
  const extract = useAi ? makeExtract(claudeClient()) : ruleExtract;
  console.log(useAi ? '공고 정리: AI(Claude)' : '공고 정리: 무료 규칙 방식 (ANTHROPIC_API_KEY 없음 — 등록하면 다음 수집부터 AI로 바뀌어요)');

  const sources: Source[] = [];
  const dataKey = process.env.DATA_GO_KR_KEY;
  if (dataKey) sources.push(publicDataSource(dataKey));
  else console.warn('DATA_GO_KR_KEY 가 없어 공공데이터포털은 건너뛰어요.');
  sources.push(...BOARDS.map((b) => boardSource(b)));

  const logs: RunLog[] = [];
  await run(sources, {
    extract,
    existingKeys: () => store.existingKeys(),
    upsert: (list) => store.upsert(list),
    logRun: async (r) => {
      logs.push(r);
      console.log(`${r.ok ? '✅' : '❌'} ${r.source}: 새 장학금 ${r.count}건${r.error ? ` — ${r.error}` : ''}`);
      await store.logRun(r);
    },
  });

  if (logs.length > 0 && logs.every((l) => !l.ok)) {
    console.error('모든 출처가 실패했어요.');
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
