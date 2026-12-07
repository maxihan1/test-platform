import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 관계조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-008',
  name: "일반 회원 토큰으로 troll_kim 번호로 GET /api/v1/accounts/relationships 호출 시 관계의 blocking 이 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 계정 = '';
  await test.step('troll_kim 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'troll_kim');
    await verify('troll_kim 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("일반 회원 토큰으로 troll_kim 번호로 GET /api/v1/accounts/relationships 호출", async () => {
    const 관계 = await 관계조회(request, params.user1Password, 계정);
    await verify("관계의 blocking 이 true 로 반환된다", 관계.body.blocking, true);
  });
});
