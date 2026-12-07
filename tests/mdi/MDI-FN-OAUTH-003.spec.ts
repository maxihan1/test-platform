import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱만들기 } from './helpers/api.helper.js';
import { 글자만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-003',
  name: "client_name 61자로 POST /api/v1/apps 호출 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    이름길이: z.number().int().describe('앱 이름 글자 수 — 61 이상').default(61),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  await test.step("client_name 61자로 POST /api/v1/apps 호출", async () => {
    const 앱 = await 앱만들기(request, { client_name: 글자만들기(params.이름길이, 'q'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    await verify("응답 코드가 422 로 반환된다", 앱.status, 422);
  });
});
