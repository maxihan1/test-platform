import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-019',
  name: "scope=write 로 client_credentials 토큰을 POST /oauth/token 에 요청 시 응답의 error 가 invalid_scope 이고 응답 코드가 400 으로 반환된다",
  apiDoc: 1,
  precondition: ["read 범위로 등록한 앱 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 아이디 = '';
  let 비밀 = '';
  await test.step('read 범위로 앱 등록', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-019'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'], scopes: 'read' });
    아이디 = String(앱.body.client_id ?? '');
    비밀 = String(앱.body.client_secret ?? '');
    await verify('등록한 앱의 client_id 가 반환된다', 아이디 !== '', true, { blocker: true });
  });
  await test.step("scope=write 로 client_credentials 토큰을 POST /oauth/token 에 요청", async () => {
    const 토큰 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀, scope: 'write' });
    const 오류 = await verify('응답의 error 가 invalid_scope 로 반환된다', 토큰.body.error, 'invalid_scope');
    const 코드 = await verify('토큰 요청 응답 코드가 400 으로 반환된다', 토큰.status, 400);
    await verify("응답의 error 가 invalid_scope 이고 응답 코드가 400 으로 반환된다", 오류 && 코드, true);
  });
});
