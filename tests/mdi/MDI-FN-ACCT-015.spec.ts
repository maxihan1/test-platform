import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-015',
  name: "일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/followers 호출 시 팔로워 목록에 fan_ryu 가 반환된다",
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
  await test.step("일반 회원 계정 번호로 토큰 없이 GET /api/v1/accounts/{id}/followers 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/followers?limit=80`);
    const 목록 = (await 응답.json()) as { acct?: unknown }[];
    await verify("팔로워 목록에 fan_ryu 가 반환된다", 목록.some((사람) => 사람.acct === 'fan_ryu'), true);
  });
});
