import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-005',
  name: "어드민 키로 origin=local 로 GET /api/v2/admin/accounts 호출 시 관리 계정 배열에 두 번째 사용자가 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 이름 = '';
  await test.step('두 번째 사용자 계정 조회', async () => {
    const 나 = await 내계정(request, params.user2Password);
    이름 = typeof 나.body.username === 'string' ? 나.body.username : '';
    await verify('두 번째 사용자 계정 이름이 조회된다', 이름 === '', false, { blocker: true });
  });
  await test.step("어드민 키로 origin=local 로 GET /api/v2/admin/accounts 호출", async () => {
    const 응답 = await admin.get(`/api/v2/admin/accounts?origin=local&username=${encodeURIComponent(이름)}`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("관리 계정 배열에 두 번째 사용자가 반환된다", 목록.some((계정) => 계정.username === 이름), true);
  });
});
