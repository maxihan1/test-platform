import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱토큰폐기 } from './helpers/account.helper.js';
import { 인증머리 } from './helpers/api.helper.js';
import { 시험앱등록, 웹로그인, 인가승인, 인가화면열기, 코드로토큰받기 } from './helpers/oauth.helper.js';
import type { 시험앱 } from './helpers/oauth.helper.js';
import { 푸시구독만들기, 푸시주소 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-050',
  name: "그 토큰을 POST /oauth/revoke 로 폐기 후 GET /api/v1/push/subscription 호출 시 폐기 전 200 이던 푸시 구독 조회가 폐기 후 401 로 반환된다",
  apiDoc: 1,
  precondition: ["웹 로그인 계정으로 로그인한 세션 보유", "푸시 구독이 있는 새 사용자 토큰 보유"],
  params: z.object({
    webLoginId: z.string().describe('웹 로그인 계정 아이디').optional().meta({ secret: true, account: '웹 로그인 계정' }),
    webLoginPassword: z.string().describe('웹 로그인 계정 암호').optional().meta({ secret: true, account: '웹 로그인 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 앱: 시험앱 = { client_id: '', client_secret: '', redirect_uri: '', scope: '' };
  let 토큰 = '';
  let 새토큰 = '';
  try {
    await test.step('웹 로그인 계정으로 로그인 후 앱 등록', async () => {
      await verify('로그인 뒤 첫 화면으로 이동한다', await 웹로그인(request, params.webLoginId, params.webLoginPassword), true, { blocker: true });
      앱 = await 시험앱등록(request);
      await verify('등록한 앱의 client_id 가 반환된다', 앱.client_id !== '', true, { blocker: true });
    });
    await test.step('인가 화면 승인으로 받은 토큰에 푸시 구독 등록', async () => {
      const 화면 = await 인가화면열기(request, 앱);
      const 받은 = await 코드로토큰받기(request, 앱, (await 인가승인(request, 화면.양식 ?? {})).code);
      토큰 = typeof 받은.body.access_token === 'string' ? 받은.body.access_token : '';
      await verify('사용자 토큰이 반환된다', 토큰 !== '', true, { blocker: true });
      await 푸시구독만들기(request, 토큰, 푸시주소(), { mention: true });
      const 구독 = await request.get('/api/v1/push/subscription', { headers: 인증머리(토큰) });
      await verify('폐기 전 푸시 구독 조회 응답 코드가 200 으로 반환된다', 구독.status(), 200, { blocker: true });
    });
    await test.step("그 토큰을 POST /oauth/revoke 로 폐기 후 GET /api/v1/push/subscription 호출", async () => {
      const 폐기 = await 앱토큰폐기(request, { token: 토큰, client_id: 앱.client_id, client_secret: 앱.client_secret });
      await verify('폐기 응답 코드가 200 으로 반환된다', 폐기, 200);
      const 응답 = await request.get('/api/v1/push/subscription', { headers: 인증머리(토큰) });
      await verify("폐기 전 200 이던 푸시 구독 조회가 폐기 후 401 로 반환된다", 응답.status(), 401);
    });
    await test.step("같은 앱과 사용자로 다시 받은 토큰으로 GET /api/v1/push/subscription 호출", async () => {
      const 화면 = await 인가화면열기(request, 앱);
      const 다시 = await 코드로토큰받기(request, 앱, (await 인가승인(request, 화면.양식 ?? {})).code);
      새토큰 = typeof 다시.body.access_token === 'string' ? 다시.body.access_token : '';
      await verify('폐기한 것과 다른 새 토큰이 반환된다', 새토큰 !== '' && 새토큰 !== 토큰, true, { blocker: true });
      const 응답 = await request.get('/api/v1/push/subscription', { headers: 인증머리(새토큰) });
      await verify("다시 받은 토큰의 푸시 구독 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    for (const 남은 of [토큰, 새토큰]) if (남은 !== '') await 앱토큰폐기(request, { token: 남은, client_id: 앱.client_id, client_secret: 앱.client_secret });
  }
});
