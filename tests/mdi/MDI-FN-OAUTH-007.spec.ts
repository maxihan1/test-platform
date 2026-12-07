import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 앱만들기 } from './helpers/api.helper.js';
import { 주소만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-007',
  name: "redirect_uris 전체 2,001자로 POST /api/v1/apps 호출 시 앱이 등록되지 않는다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    주소길이: z.number().int().describe('되돌아갈 주소 전체 글자 수 — 2,001 이상').default(2001),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  await test.step("redirect_uris 전체 2,001자로 POST /api/v1/apps 호출", async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-007'), redirect_uris: [주소만들기('https://qa.example/', params.주소길이)] });
    const 거절 = await verify('응답 코드가 401 · 429 가 아닌 4xx 로 반환된다', 앱.status >= 400 && 앱.status < 500 && ![401, 429].includes(앱.status), true);
    const 안됨 = await verify('등록된 앱의 client_id 가 반환되지 않는다', typeof 앱.body.client_id === 'string', false);
    await verify("앱이 등록되지 않는다", 거절 && 안됨, true);
  });
});
