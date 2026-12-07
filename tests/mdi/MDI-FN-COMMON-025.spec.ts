import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-025',
  name: "limit=80 으로 GET /api/v1/notifications 호출 시 알림 80건 이하가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    limit: z.number().int().describe('limit 값 — 정수').default(80),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  await test.step("limit=80 으로 GET /api/v1/notifications 호출", async () => {
    const 응답 = await request.get(`/api/v1/notifications?limit=${params.limit}`, { headers: 인증머리(params.user1Password) });
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("알림 80건 이하가 반환된다", 목록.length <= 80, true);
  });
});
