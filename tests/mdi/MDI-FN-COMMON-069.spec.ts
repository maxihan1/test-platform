import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-069',
  name: "status 501자로 POST /api/v1/statuses 호출 시 응답의 error 에 \"최대 500자까지 입력할 수 있습니다\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("status 501자로 POST /api/v1/statuses 호출", async () => {
      const 글 = await 글쓰기(request, params.user1Password, { status: '가'.repeat(501), visibility: 'private' });
      번호 = 글.id;
      await verify("응답의 error 에 \"최대 500자까지 입력할 수 있습니다\" 가 반환된다", typeof 글.body.error === 'string' && 글.body.error.includes('최대 500자까지 입력할 수 있습니다'), true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 번호);
  }
});
