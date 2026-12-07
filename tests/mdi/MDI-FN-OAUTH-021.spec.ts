import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-021',
  name: "client_credentials 토큰 발급 요청 시 토큰 응답에 expires_in 이 반환되지 않는다",
  apiDoc: 1,
  precondition: ["새로 등록한 앱 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 아이디 = '';
  let 비밀 = '';
  await test.step('앱 등록', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-021'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    아이디 = String(앱.body.client_id ?? '');
    비밀 = String(앱.body.client_secret ?? '');
    await verify('등록한 앱의 client_id 가 반환된다', 아이디 !== '', true, { blocker: true });
  });
  await test.step("client_credentials 토큰 발급 요청", async () => {
    const 토큰 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀 });
    await verify('토큰 응답에 access_token 이 반환된다', typeof 토큰.body.access_token === 'string', true);
    await verify("토큰 응답에 expires_in 이 반환되지 않는다", 'expires_in' in 토큰.body, false);
  });
});
