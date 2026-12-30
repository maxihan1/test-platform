import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-120',
  name: "admin 범위 없는 관리자 토큰으로 GET /api/v1/admin/accounts 호출 시 응답 코드가 403 이고 error 가 \"This action is outside the authorized scopes\" 로 반환된다",
  apiDoc: 1,
  precondition: ["admin 범위 없는 관리자 토큰 보유"],
  params: z.object({
    adminNoScopePassword: z.string().describe('admin 범위 없는 관리자 토큰').optional().meta({ secret: true, account: 'admin 범위 없는 관리자 토큰' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("admin 범위 없는 관리자 토큰으로 GET /api/v1/admin/accounts 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/accounts', { headers: 인증머리(params.adminNoScopePassword) });
    const 코드 = await verify('응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('응답의 error 가 "This action is outside the authorized scopes" 로 반환된다', (await 본문읽기(응답)).error, 'This action is outside the authorized scopes');
    await verify("응답 코드가 403 이고 error 가 \"This action is outside the authorized scopes\" 로 반환된다", 코드 && 오류, true);
  });
});
