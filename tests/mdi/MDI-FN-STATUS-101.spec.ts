import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-101',
  name: "multiple · hide_totals 없이 설문 글 작성 시 poll 의 multiple 이 false 로 반환된다",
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
  try {
    await test.step('multiple · hide_totals 없이 설문 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('poll'), poll: { options: ['가', '나'], expires_in: 86400 }, visibility: 'unlisted' });
      글 = 만든.id;
      const 설문 = (만든.body.poll ?? {}) as Record<string, unknown>;
      await verify('준비 설문 번호가 반환된다', typeof 설문.id === 'string', true, { blocker: true });
      const 조회 = await request.get(`/api/v1/polls/${String(설문.id)}`, { headers: 인증머리(params.user2Password) });
      const 남의설문 = (await 조회.json().catch(() => ({}))) as Record<string, unknown>;
      const 항목들 = Array.isArray(남의설문.options) ? (남의설문.options as Record<string, unknown>[]) : [];
      await verify('두 번째 사용자가 조회한 설문의 항목마다 votes_count 가 숫자로 반환된다', 항목들.length > 0 && 항목들.every((o) => typeof o.votes_count === 'number'), true);
      await verify('poll 의 multiple 이 false 로 반환된다', 설문.multiple, false);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
