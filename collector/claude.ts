import Anthropic from '@anthropic-ai/sdk';
import type { LlmClient } from './extract';

/** 실제 Claude 클라이언트. 키는 ANTHROPIC_API_KEY 환경변수(GitHub Secrets). */
export function claudeClient(): LlmClient {
  const client = new Anthropic({ timeout: 60_000, maxRetries: 2 });
  return {
    async complete(prompt: string): Promise<string> {
      const res = await client.messages.create({
        model: 'claude-haiku-5-5',
        max_tokens: 4000,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: prompt }],
      });
      if (res.stop_reason === 'refusal') return ''; // 거절은 재시도해도 같음 → '공고 전체' 확인 필요로 저장
      return res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    },
  };
}
