import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱토큰폐기 } from './helpers/account.helper.js';
import { 내계정 } from './helpers/api.helper.js';
import { 시험앱등록, 웹로그인, 인가승인, 인가화면열기, 코드로토큰받기 } from './helpers/oauth.helper.js';
import type { 시험앱 } from './helpers/oauth.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-046',
  name: "response_type=code 와 앱의 client_id · redirect_uri 로 GET /oauth/authorize 호출 시 응답 코드가 200 이고 앱 승인 양식이 반환된다",
  apiDoc: 1,
  precondition: ["웹 로그인 계정으로 로그인한 세션 보유", "새로 등록한 앱 보유"],
  params: z.object({
    webLoginId: z.string().describe('웹 로그인 계정 아이디').optional().meta({ secret: true, account: '웹 로그인 계정' }),
    webLoginPassword: z.string().describe('웹 로그인 계정 암호').optional().meta({ secret: true, account: '웹 로그인 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 앱: 시험앱 = { client_id: '', client_secret: '', redirect_uri: '', scope: '' };
  let 양식: Record<string, string> = {};
  let code = '';
  let 토큰 = '';
  try {
    await test.step('웹 로그인 계정으로 로그인 후 앱 등록', async () => {
      await verify('로그인 뒤 첫 화면으로 이동한다', await 웹로그인(request, params.webLoginId, params.webLoginPassword), true, { blocker: true });
      앱 = await 시험앱등록(request);
      await verify('등록한 앱의 client_id 가 반환된다', 앱.client_id !== '', true, { blocker: true });
    });
    await test.step("response_type=code 와 앱의 client_id · redirect_uri 로 GET /oauth/authorize 호출", async () => {
      const 화면 = await 인가화면열기(request, 앱);
      양식 = 화면.양식 ?? {};
      const 코드 = await verify('인가 화면 응답 코드가 200 으로 반환된다', 화면.status, 200);
      const 승인 = await verify('승인 양식의 client_id 가 등록한 앱으로 반환된다', 양식.client_id, 앱.client_id, { blocker: true });
      await verify("응답 코드가 200 이고 앱 승인 양식이 반환된다", 코드 && 승인, true);
    });
    await test.step("인가 화면에서 승인", async () => {
      const 승인 = await 인가승인(request, 양식);
      code = 승인.code;
      const 주소 = await verify('돌아가는 주소가 등록한 redirect_uri 로 반환된다', 승인.주소.startsWith(`${앱.redirect_uri}?`), true);
      const 받음 = await verify('주소에 code 가 반환된다', code !== '', true, { blocker: true });
      await verify("등록한 redirect_uri 로 돌아가는 주소에 code 가 반환된다", 주소 && 받음, true);
    });
    await test.step("grant_type=authorization_code 와 받은 code 로 POST /oauth/token 호출", async () => {
      const 응답 = await 코드로토큰받기(request, 앱, code);
      토큰 = typeof 응답.body.access_token === 'string' ? 응답.body.access_token : '';
      await verify("응답에 access_token 이 반환된다", 토큰 !== '', true, { blocker: true });
    });
    await test.step("받은 토큰으로 GET /api/v1/accounts/verify_credentials 호출", async () => {
      const 나 = await 내계정(request, 토큰);
      await verify("로그인한 사용자의 계정이 200 으로 반환된다", 나.status === 200 && 나.id !== '', true);
    });
  } finally {
    if (토큰 !== '') await 앱토큰폐기(request, { token: 토큰, client_id: 앱.client_id, client_secret: 앱.client_secret });
  }
});
