import { defineCase, test, verify } from '@platform/kit';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-068',
  name: "?lang=ja 와 잘못된 토큰으로 GET /api/v1/timelines/home 호출 시 응답의 error 가 일본어 문구로 반환된다",
  apiDoc: 1,
  precondition: ["잘못된 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("?lang=ja 와 잘못된 토큰으로 GET /api/v1/timelines/home 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/home?lang=ja', { headers: 인증머리('qa-invalid-token') });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("응답의 error 가 일본어 문구로 반환된다", typeof 몸.error === 'string' && /[\u3040-\u30ff]/.test(몸.error), true);
  });
});
