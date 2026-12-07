import { defineCase, test, verify } from '@platform/kit';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-067',
  name: "Accept-Language: en 과 잘못된 토큰으로 GET /api/v1/timelines/home 호출 시 응답의 error 가 \"The access token is invalid\" 로 반환된다",
  apiDoc: 1,
  precondition: ["잘못된 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("Accept-Language: en 과 잘못된 토큰으로 GET /api/v1/timelines/home 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/home', { headers: { ...인증머리('qa-invalid-token'), 'Accept-Language': 'en' } });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("응답의 error 가 \"The access token is invalid\" 로 반환된다", 몸.error, 'The access token is invalid');
  });
});
