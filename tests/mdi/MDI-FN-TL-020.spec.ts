import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-020',
  name: "홈이 빈 계정 토큰으로 GET /api/v1/timelines/home 호출 시 응답이 200 과 빈 배열로 반환된다",
  apiDoc: 1,
  precondition: ["홈이 빈 계정 토큰 보유"],
  params: z.object({
    emptyPassword: z.string().describe('홈이 빈 계정 토큰').optional().meta({ secret: true, account: '홈이 빈 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step('홈이 빈 계정 토큰으로 GET /api/v1/timelines/home 호출', async () => {
    const 응답 = await request.get('/api/v1/timelines/home', { headers: 인증머리(params.emptyPassword) });
    const 몸 = (await 응답.json().catch(() => null)) as unknown;
    const 코드 = await verify('홈 타임라인 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 빈배열 = await verify('홈 타임라인이 빈 배열로 반환된다', Array.isArray(몸) && 몸.length === 0, true);
    await verify('응답이 200 과 빈 배열로 반환된다', 코드 && 빈배열, true);
  });
});
