import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-046',
  name: "두 번째 사용자 필터로 GET /api/v2/filters/{id} 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("두 번째 사용자 필터 생성", async () => {
      번호 = (await 필터만들기(request, params.user2Password, { title: 고유이름('filter'), context: ['home'], filter_action: 'warn' })).id;
      await verify('두 번째 사용자 필터가 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("두 번째 사용자 필터로 GET /api/v2/filters/{id} 호출", async () => {
      const 응답 = await request.get(`/api/v2/filters/${번호}`, { headers: 인증머리(params.user1Password) });
      await verify("응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 필터지우기(request, params.user2Password, 번호);
  }
});
