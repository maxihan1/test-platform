import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-022',
  name: "같은 앱 · 범위로 client_credentials 토큰 두 번 발급 요청 시 두 응답의 access_token 이 같은 값으로 반환된다",
  apiDoc: 1,
  precondition: ["새로 등록한 앱 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 아이디 = '';
  let 비밀 = '';
  await test.step('앱 등록', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-022'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    아이디 = String(앱.body.client_id ?? '');
    비밀 = String(앱.body.client_secret ?? '');
    await verify('등록한 앱의 client_id 가 반환된다', 아이디 !== '', true, { blocker: true });
  });
  await test.step("같은 앱 · 범위로 client_credentials 토큰 두 번 발급 요청", async () => {
    const 첫 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀, scope: 'read' });
    const 둘 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀, scope: 'read' });
    await verify('첫 응답에 access_token 이 반환된다', typeof 첫.body.access_token === 'string', true);
    await verify("두 응답의 access_token 이 같은 값으로 반환된다", 둘.body.access_token, 첫.body.access_token);
  });
});
