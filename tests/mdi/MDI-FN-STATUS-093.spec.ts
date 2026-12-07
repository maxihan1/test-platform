import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-093',
  name: "poll[options][] 5개로 글 작성 시 설문 글이 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    항목수: z.number().int().describe('설문 항목 수 — 5~10개').default(5),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  try {
    await test.step('poll[options][] 5개로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('poll'), poll: { options: Array.from({ length: params.항목수 }, (_, i) => `항목 ${i + 1}`), expires_in: 86400 }, visibility: 'unlisted' });
      글 = 만든.id;
      await verify('설문 글이 만들어지지 않는다', 글 !== '', false);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
