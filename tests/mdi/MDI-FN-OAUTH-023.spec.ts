import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기, 인증머리 } from './helpers/api.helper.js';
import { 앱토큰폐기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-023',
  name: "그 토큰을 POST /oauth/revoke 로 폐기 후 GET /api/v1/apps/verify_credentials 호출 시 폐기한 토큰의 응답 코드가 401 로 반환된다",
  apiDoc: 1,
  precondition: ["새로 받은 앱 토큰 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 아이디 = '';
  let 비밀 = '';
  let 앱토큰 = '';
  await test.step('앱 등록 후 앱 토큰 발급', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-023'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    아이디 = String(앱.body.client_id ?? '');
    비밀 = String(앱.body.client_secret ?? '');
    const 토큰 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀 });
    앱토큰 = String(토큰.body.access_token ?? '');
    await verify('새로 받은 앱 토큰이 반환된다', 앱토큰 !== '', true, { blocker: true });
  });
  await test.step("그 토큰을 POST /oauth/revoke 로 폐기 후 GET /api/v1/apps/verify_credentials 호출", async () => {
    await 앱토큰폐기(request, { client_id: 아이디, client_secret: 비밀, token: 앱토큰 });
    const 응답 = await request.get('/api/v1/apps/verify_credentials', { headers: 인증머리(앱토큰) });
    await verify("폐기한 토큰의 응답 코드가 401 로 반환된다", 응답.status(), 401);
  });
});
