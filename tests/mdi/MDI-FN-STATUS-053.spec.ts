import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-053',
  name: "일반 회원 토큰으로 GET /api/v1/scheduled_statuses 호출 시 예약 글이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step('일반 회원 토큰으로 GET /api/v1/scheduled_statuses 호출', async () => {
    const 응답 = await request.get('/api/v1/scheduled_statuses', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json().catch(() => null)) as unknown;
    await verify('예약 글이 1건 이상 반환된다', Array.isArray(몸) && 몸.length >= 1, true);
  });
});
