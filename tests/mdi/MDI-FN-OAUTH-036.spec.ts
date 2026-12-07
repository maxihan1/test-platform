import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기, 앱토큰받기, 인증머리 } from './helpers/api.helper.js';
import { 앱토큰폐기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-036',
  name: "폐기한 토큰으로 GET /api/v1/timelines/public 호출 시 응답의 error 가 \"액세스 토큰이 삭제되었습니다.\" 로 반환된다",
  apiDoc: 1,
  precondition: ["폐기한 앱 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 앱토큰 = '';
  await test.step('앱 등록 후 앱 토큰 발급과 폐기', async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-036'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    const 아이디 = String(앱.body.client_id ?? '');
    const 비밀 = String(앱.body.client_secret ?? '');
    const 토큰 = await 앱토큰받기(request, { client_id: 아이디, client_secret: 비밀 });
    앱토큰 = String(토큰.body.access_token ?? '');
    const 폐기 = await 앱토큰폐기(request, { client_id: 아이디, client_secret: 비밀, token: 앱토큰 });
    await verify('앱 토큰 폐기 응답 코드가 200 으로 반환된다', 폐기, 200, { blocker: true });
  });
  await test.step("폐기한 토큰으로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get('/api/v1/timelines/public?limit=1', { headers: 인증머리(앱토큰) });
    const 몸 = (await 응답.json()) as { error?: unknown };
    await verify("응답의 error 가 \"액세스 토큰이 삭제되었습니다.\" 로 반환된다", 몸.error, '액세스 토큰이 삭제되었습니다.');
  });
});
