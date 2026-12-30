import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱토큰받기 } from './helpers/api.helper.js';
import { 시험앱등록 } from './helpers/oauth.helper.js';
import type { 시험앱 } from './helpers/oauth.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-047',
  name: "grant_type=password 와 맞는 아이디 · 암호로 POST /oauth/token 호출 시 응답 코드가 4xx 이고 access_token 이 반환되지 않는다",
  apiDoc: 1,
  precondition: ["웹 로그인 계정 보유", "새로 등록한 앱 보유"],
  params: z.object({
    webLoginId: z.string().describe('웹 로그인 계정 아이디').optional().meta({ secret: true, account: '웹 로그인 계정' }),
    webLoginPassword: z.string().describe('웹 로그인 계정 암호').optional().meta({ secret: true, account: '웹 로그인 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 앱: 시험앱 = { client_id: '', client_secret: '', redirect_uri: '', scope: '' };
  await test.step('앱 등록', async () => {
    앱 = await 시험앱등록(request);
    await verify('등록한 앱의 client_id 가 반환된다', 앱.client_id !== '', true, { blocker: true });
  });
  await test.step("grant_type=password 와 맞는 아이디 · 암호로 POST /oauth/token 호출", async () => {
    const 응답 = await 앱토큰받기(request, { grant_type: 'password', client_id: 앱.client_id, client_secret: 앱.client_secret, username: params.webLoginId, password: params.webLoginPassword, scope: 'read' });
    const 거절 = await verify('응답 코드가 429 가 아닌 4xx 로 반환된다', 응답.status >= 400 && 응답.status < 500 && 응답.status !== 429, true);
    const 없음 = await verify('access_token 이 반환되지 않는다', 응답.body.access_token === undefined, true);
    await verify("응답 코드가 4xx 이고 access_token 이 반환되지 않는다", 거절 && 없음, true);
  });
});
