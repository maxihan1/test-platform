import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-045',
  name: "expires_in=3600 으로 필터 만들기 시 필터의 expires_at 이 지금부터 1시간 뒤로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("expires_in=3600 으로 필터 만들기", async () => {
      const 보낸때 = Date.now();
      const 만든 = await 필터만들기(request, params.user1Password, { title: 고유이름('filter'), context: ['home'], filter_action: 'warn', expires_in: 3600 });
      const 받은때 = Date.now();
      번호 = 만든.id;
      const 만료 = Date.parse(String(만든.body.expires_at ?? ''));
      const 안 = 만료 >= 보낸때 + 3_600_000 - 2_000 && 만료 <= 받은때 + 3_600_000 + 2_000;
      await verify("필터의 expires_at 이 지금부터 1시간 뒤로 반환된다", 안, true);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
