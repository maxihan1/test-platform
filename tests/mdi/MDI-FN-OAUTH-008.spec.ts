import { defineCase, test, verify } from '@platform/kit';

import { 고유이름, 앱만들기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-008',
  name: "scopes 없이 POST /api/v1/apps 호출 시 등록된 앱의 scopes 가 read 하나로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("scopes 없이 POST /api/v1/apps 호출", async () => {
    const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth-008'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'] });
    const 범위 = 앱.body.scopes;
    await verify("등록된 앱의 scopes 가 read 하나로 반환된다", Array.isArray(범위) ? 범위.join(' ') : String(범위), 'read');
  });
});
