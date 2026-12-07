import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-099',
  name: "poll[expires_in] 2,629,746초로 설문 글 작성 시 설문 글이 작성된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    설문초: z.number().int().describe('설문 기간 초 — 300~2,629,746초').default(2_629_746),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  try {
    await test.step('poll[expires_in] 2,629,746초로 설문 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('poll'), poll: { options: ['가', '나'], expires_in: params.설문초 }, visibility: 'unlisted' });
      글 = 만든.id;
      await verify('설문 글이 작성된다', 글 !== '', true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
