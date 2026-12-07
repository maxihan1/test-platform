import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-007',
  name: "어드민 키로 두 번째 사용자 계정 번호의 GET /api/v1/admin/accounts/{id} 호출 시 계정 상세에 email 과 role 이 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "두 번째 사용자 계정 등록 상태"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 계정 = '';
  await test.step('두 번째 사용자 계정 번호 조회', async () => {
    계정 = (await 내계정(request, params.user2Password)).id;
    await verify('준비한 대상 번호가 조회된다', 계정 === '', false, { blocker: true });
  });
  await test.step("어드민 키로 두 번째 사용자 계정 번호의 GET /api/v1/admin/accounts/{id} 호출", async () => {
    const 응답 = await admin.get(`/api/v1/admin/accounts/${계정}`);
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 값1 = await verify("계정 상세에 email 이 반환된다", typeof 몸.email === 'string', true);
    const 값2 = await verify("계정 상세에 role 이 반환된다", typeof 몸.role === 'object' && 몸.role !== null, true);
    await verify("계정 상세에 email 과 role 이 반환된다", 값1 && 값2, true);
  });
});
