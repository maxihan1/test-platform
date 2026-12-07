import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 투표하기 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-POLL-002',
  name: "두 번째 사용자 설문에 choices[]=0 으로 POST /api/v1/polls/{id}/votes 투표 시 설문의 voted 가 true 이고 own_votes 가 [0] 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 설문 = '';
  try {
    await test.step('두 번째 사용자 설문 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user2Password, { status: 고유이름('poll'), poll: { options: ['가', '나'], expires_in: 86400 }, visibility: 'unlisted' });
      글 = 만든.id;
      const 설문칸 = (만든.body.poll ?? {}) as Record<string, unknown>;
      설문 = typeof 설문칸.id === 'string' ? 설문칸.id : '';
      await verify('두 번째 사용자 설문 글이 작성된다', 설문 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자 설문에 choices[]=0 으로 POST /api/v1/polls/{id}/votes 투표', async () => {
      const 투표 = await 투표하기(request, params.user1Password, 설문, [0]);
      const 참여 = await verify('설문의 voted 가 true 로 반환된다', 투표.body.voted, true);
      const 내표 = await verify('설문의 own_votes 가 [0] 으로 반환된다', JSON.stringify(투표.body.own_votes ?? null), '[0]');
      await verify('설문의 voted 가 true 이고 own_votes 가 [0] 으로 반환된다', 참여 && 내표, true);
    });
  } finally {
    await 글지우기(request, params.user2Password, 글);
  }
});
