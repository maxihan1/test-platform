import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-001',
  name: "client_name · redirect_uris 를 담아 POST /api/v1/apps 호출 시 응답에 client_id 와 client_secret 이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("client_name · redirect_uris 를 담아 POST /api/v1/apps 호출", async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-001'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    const 아이디 = await verify('client_id 가 반환된다', typeof 앱.body.client_id === 'string' && 앱.body.client_id !== '', true);
    const 비밀 = await verify('client_secret 이 반환된다', typeof 앱.body.client_secret === 'string' && 앱.body.client_secret !== '', true);
    await verify("응답에 client_id 와 client_secret 이 반환된다", 아이디 && 비밀, true);
  });
});
