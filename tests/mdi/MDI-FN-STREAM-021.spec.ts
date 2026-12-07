import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-021',
  name: "GET /api/v1/streaming/unknown 호출 시 응답 코드가 400 이고 error 가 \"Unknown channel requested\" 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/streaming/unknown 호출", async () => {
    const 응답 = await request.get('/api/v1/streaming/unknown', { headers: 인증머리(params.user1Password), timeout: 10_000 });
    const 몸 = (await 응답.json()) as { error?: unknown };
    const 코드 = await verify('없는 채널 응답 코드가 400 으로 반환된다', 응답.status(), 400);
    const 오류 = await verify('error 가 "Unknown channel requested" 로 반환된다', 몸.error, 'Unknown channel requested');
    await verify("응답 코드가 400 이고 error 가 \"Unknown channel requested\" 로 반환된다", 코드 && 오류, true);
  });
});
