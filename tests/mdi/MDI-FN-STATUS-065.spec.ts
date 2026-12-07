import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-065',
  name: "status 500자로 POST /api/v1/statuses 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('글 글자 수 — 1~500자').default(500),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 합산글 = '';
  try {
    await test.step('status 500자로 POST /api/v1/statuses 호출', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '가'.repeat(params.글자수), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('응답 코드가 200 으로 반환된다', 만든.status, 200);
    });
    await test.step('status 490자와 spoiler_text 10자로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '가'.repeat(490), spoiler_text: '나'.repeat(10), visibility: 'unlisted' });
      합산글 = 만든.id;
      await verify('합산 500자 글의 응답 코드가 200 으로 반환된다', 만든.status, 200);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    await 글지우기(request, params.user1Password, 합산글);
  }
});
