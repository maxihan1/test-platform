import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-068',
  name: "추천 계정 하나에 DELETE /api/v1/suggestions/{account_id} 호출 시 숨긴 계정의 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  held: '보류 — 추천 계정',
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 계정 = '';
  await test.step('추천 계정 조회', async () => {
    const 응답 = await request.get('/api/v1/suggestions', { headers: 인증머리(토큰) });
    const 목록 = (await 응답.json()) as { id?: unknown }[];
    계정 = typeof 목록[0]?.id === 'string' ? 목록[0].id : '';
    await verify('추천 계정이 1건 이상 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("추천 계정 하나에 DELETE /api/v1/suggestions/{account_id} 호출", async () => {
    const 응답 = await request.delete(`/api/v1/suggestions/${계정}`, { headers: 인증머리(토큰) });
    await verify("숨긴 계정의 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
