import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 앱만들기 } from './helpers/api.helper.js';
import { 주소만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-006',
  name: "redirect_uris 전체 2,000자로 POST /api/v1/apps 호출 시 앱이 등록되어 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    주소길이: z.number().int().describe('되돌아갈 주소 전체 글자 수 — 30~2,000').default(2000),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  await test.step("redirect_uris 전체 2,000자로 POST /api/v1/apps 호출", async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-006'), redirect_uris: [주소만들기('https://qa.example/', params.주소길이)] });
    await verify("앱이 등록되어 응답 코드가 200 으로 반환된다", 앱.status, 200);
  });
});
