import { defineCase, test, verify } from '@platform/kit';

import { 앱토큰받기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-017',
  name: "틀린 client_id · client_secret 으로 POST /oauth/token 호출 시 응답의 error 가 invalid_client 이고 응답 코드가 401 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("틀린 client_id · client_secret 으로 POST /oauth/token 호출", async () => {
    const 토큰 = await 앱토큰받기(request, { client_id: 'qa-wrong-client', client_secret: 'qa-wrong-secret' });
    const 오류 = await verify('응답의 error 가 invalid_client 로 반환된다', 토큰.body.error, 'invalid_client');
    const 코드 = await verify('토큰 요청 응답 코드가 401 로 반환된다', 토큰.status, 401);
    await verify("응답의 error 가 invalid_client 이고 응답 코드가 401 로 반환된다", 오류 && 코드, true);
  });
});
