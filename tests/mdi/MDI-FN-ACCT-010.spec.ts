import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-010',
  name: "일반 회원 토큰으로 hana_photo 번호로 GET /api/v1/accounts/familiar_followers 호출 시 응답 항목의 id 가 hana_photo 번호로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('hana_photo 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'hana_photo');
    await verify('hana_photo 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("일반 회원 토큰으로 hana_photo 번호로 GET /api/v1/accounts/familiar_followers 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/familiar_followers?id[]=${계정}`, { headers: 인증머리(params.user1Password) });
    const 목록 = (await 응답.json()) as { id?: unknown; accounts?: unknown }[];
    await verify('응답 항목의 accounts 가 배열로 반환된다', Array.isArray(목록[0]?.accounts), true);
    await verify("응답 항목의 id 가 hana_photo 번호로 반환된다", 목록[0]?.id, 계정);
  });
});
