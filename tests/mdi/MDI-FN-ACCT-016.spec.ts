import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-016',
  name: "일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/following 호출 시 팔로잉 계정이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('일반 회원 계정 번호 조회', async () => {
    계정 = (await 내계정(request, params.user1Password)).id;
    await verify('일반 회원 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/following 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/following`);
    const 목록 = (await 응답.json()) as unknown[];
    await verify("팔로잉 계정이 1건 이상 반환된다", 목록.length >= 1, true);
  });
});
