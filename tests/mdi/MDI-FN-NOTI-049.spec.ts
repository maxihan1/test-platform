import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 응답읽기, 푸시구독만들기, 푸시구독지우기, 푸시주소 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-049',
  name: "구독을 만든 뒤 GET /api/v1/push/subscription 호출 시 응답에 server_key 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  try {
    await test.step("푸시 구독 생성", async () => {
      const 만든 = await 푸시구독만들기(request, params.user1Password, 푸시주소(), { mention: true, follow: true });
      await verify('푸시 구독이 생성된다', 만든.status, 200, { blocker: true });
    });
    await test.step("구독을 만든 뒤 GET /api/v1/push/subscription 호출", async () => {
      const 받은 = await 응답읽기(await request.get('/api/v1/push/subscription', { headers: 머리 }));
      await verify("응답에 server_key 가 반환된다", typeof 받은.body.server_key === 'string' && 받은.body.server_key !== '', true);
    });
  } finally {
    await 푸시구독지우기(request, params.user1Password);
  }
});
