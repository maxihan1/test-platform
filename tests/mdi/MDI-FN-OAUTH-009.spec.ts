import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-009',
  name: "모르는 범위 qa_unknown 을 담아 POST /api/v1/apps 호출 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("모르는 범위 qa_unknown 을 담아 POST /api/v1/apps 호출", async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-009'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'], scopes: 'qa_unknown' });
    await verify("응답 코드가 422 로 반환된다", 앱.status, 422);
  });
});
