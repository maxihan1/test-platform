import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-013',
  name: "두 번째 사용자 토큰으로 yuna_locked 의 GET /api/v1/accounts/{id}/statuses 호출 시 팔로워만 공개 글이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["두 번째 사용자 토큰 보유"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('yuna_locked 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'yuna_locked');
    await verify('yuna_locked 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("두 번째 사용자 토큰으로 yuna_locked 의 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses`, { headers: 인증머리(params.user2Password) });
    const 목록 = (await 응답.json()) as { visibility?: unknown }[];
    await verify("팔로워만 공개 글이 1건 이상 반환된다", 목록.filter((글) => 글.visibility === 'private').length >= 1, true);
  });
});
