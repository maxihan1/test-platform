import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-037',
  name: "GET /api/v1/notifications/requests/merged 호출 시 응답의 merged 가 true 또는 false 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/notifications/requests/merged 호출", async () => {
    const 응답 = await request.get('/api/v1/notifications/requests/merged', { headers: 인증머리(params.user1Password) });
    const 받은 = await 응답읽기(응답);
    await verify("응답의 merged 가 true 또는 false 로 반환된다", typeof 받은.body.merged, 'boolean');
  });
});
