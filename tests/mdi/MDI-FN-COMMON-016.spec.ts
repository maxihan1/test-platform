import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-016',
  name: "offset=-1 로 GET /api/v2/search 호출 시 응답의 error 가 \"Pagination values for offset and limit must be positive\" 이고 응답 코드가 400 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("offset=-1 로 GET /api/v2/search 호출", async () => {
    const 응답 = await request.get('/api/v2/search?q=qa&offset=-1', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 문구 = await verify('검색 응답의 error 가 "Pagination values for offset and limit must be positive" 로 반환된다', 몸.error, 'Pagination values for offset and limit must be positive');
    const 코드 = await verify('검색 응답 코드가 400 으로 반환된다', 응답.status(), 400);
    await verify("응답의 error 가 \"Pagination values for offset and limit must be positive\" 이고 응답 코드가 400 으로 반환된다", 문구 && 코드, true);
  });
});
