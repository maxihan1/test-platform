import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 푸시구독지우기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-057',
  name: "구독이 없는 상태로 PUT /api/v1/push/subscription 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  try {
    await test.step("푸시 구독 삭제", async () => {
      const 지움 = await 푸시구독지우기(request, params.user1Password);
      await verify('푸시 구독 삭제 요청이 처리된다', 지움, 200, { blocker: true });
    });
    await test.step("구독이 없는 상태로 PUT /api/v1/push/subscription 호출", async () => {
      const 응답 = await request.put('/api/v1/push/subscription', { headers: 머리, data: { data: { alerts: { follow: false } } } });
      await verify("응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 푸시구독지우기(request, params.user1Password);
  }
});
