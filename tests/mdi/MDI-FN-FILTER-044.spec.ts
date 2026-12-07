import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-044',
  name: "context[]=unknown 으로 필터 만들기 시 응답 코드가 422 로 반환된다",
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
    await test.step("context[]=unknown 으로 필터 만들기", async () => {
      const 만든 = await 필터만들기(request, params.user1Password, { title: 고유이름('filter'), context: ['unknown'], filter_action: 'warn' });
      번호 = 만든.id;
      await verify("응답 코드가 422 로 반환된다", 만든.status, 422);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
