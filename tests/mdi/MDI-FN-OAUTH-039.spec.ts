import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리계정조치, 관리계정풀기 } from './helpers/admin.helper.js';
import { 내계정, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-039',
  name: "두 번째 사용자 토큰으로 GET /api/v1/accounts/verify_credentials 호출 시 응답의 error 가 \"Your login is currently disabled\" 로 반환된다",
  apiDoc: 1,
  precondition: ["두 번째 사용자 로그인 비활성 상태"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  let 번호 = '';
  try {
    await test.step('두 번째 사용자 로그인 비활성 처리', async () => {
      번호 = (await 내계정(request, params.user2Password)).id;
      const 코드 = 번호 === '' ? 0 : await 관리계정조치(admin, 번호, 'disable');
      await verify('두 번째 사용자 로그인 비활성 처리 응답 코드가 200 으로 반환된다', 코드, 200, { blocker: true });
    });
    await test.step("두 번째 사용자 토큰으로 GET /api/v1/accounts/verify_credentials 호출", async () => {
      const 응답 = await request.get('/api/v1/accounts/verify_credentials', { headers: 인증머리(params.user2Password) });
      const 몸 = (await 응답.json()) as { error?: unknown };
      await verify("응답의 error 가 \"Your login is currently disabled\" 로 반환된다", 몸.error, 'Your login is currently disabled');
    });
  } finally {
    await 관리계정풀기(admin, 번호, 'enable');
  }
});
