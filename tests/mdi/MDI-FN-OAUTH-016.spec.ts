import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-016',
  name: "grant_type=client_credentials 와 client_id · client_secret 으로 POST /oauth/token 호출 시 응답에 access_token 이 반환된다",
  apiDoc: 1,
  precondition: ["새로 등록한 앱 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 아이디 = '';
  let 비밀 = '';
  await test.step('앱 등록', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-016'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    아이디 = String(앱.body.client_id ?? '');
    비밀 = String(앱.body.client_secret ?? '');
    await verify('등록한 앱의 client_id 가 반환된다', 아이디 !== '', true, { blocker: true });
  });
  await test.step("grant_type=client_credentials 와 client_id · client_secret 으로 POST /oauth/token 호출", async () => {
    const 토큰 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀 });
    await verify("응답에 access_token 이 반환된다", typeof 토큰.body.access_token === 'string' && 토큰.body.access_token !== '', true);
  });
});
