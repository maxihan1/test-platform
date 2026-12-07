import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-018',
  name: "grant_type=authorization_code 와 틀린 code 로 POST /oauth/token 호출 시 응답의 error 가 invalid_grant 이고 응답 코드가 400 으로 반환된다",
  apiDoc: 1,
  precondition: ["새로 등록한 앱 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 아이디 = '';
  let 비밀 = '';
  await test.step('앱 등록', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-018'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    아이디 = String(앱.body.client_id ?? '');
    비밀 = String(앱.body.client_secret ?? '');
    await verify('등록한 앱의 client_id 가 반환된다', 아이디 !== '', true, { blocker: true });
  });
  await test.step("grant_type=authorization_code 와 틀린 code 로 POST /oauth/token 호출", async () => {
    const 토큰 = await 앱토큰받기(request, {
      grant_type: 'authorization_code',
      code: 'qa-wrong-code',
      redirect_uri: 'urn:ietf:wg:oauth:2.0:oob',
      client_id: 아이디,
      client_secret: 비밀,
    });
    const 오류 = await verify('응답의 error 가 invalid_grant 로 반환된다', 토큰.body.error, 'invalid_grant');
    const 코드 = await verify('토큰 요청 응답 코드가 400 으로 반환된다', 토큰.status, 400);
    await verify("응답의 error 가 invalid_grant 이고 응답 코드가 400 으로 반환된다", 오류 && 코드, true);
  });
});
