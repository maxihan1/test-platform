import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { createHash } from 'node:crypto';

import { 시험앱등록, 웹로그인, 인가화면열기 } from './helpers/oauth.helper.js';
import type { 시험앱 } from './helpers/oauth.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-048',
  name: "code_challenge_method=plain 으로 GET /oauth/authorize 호출 시 응답 코드가 400 이고 승인 양식이 없는 오류 화면이 반환된다",
  apiDoc: 1,
  precondition: ["웹 로그인 계정으로 로그인한 세션 보유", "새로 등록한 앱 보유"],
  params: z.object({
    webLoginId: z.string().describe('웹 로그인 계정 아이디').optional().meta({ secret: true, account: '웹 로그인 계정' }),
    webLoginPassword: z.string().describe('웹 로그인 계정 암호').optional().meta({ secret: true, account: '웹 로그인 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 앱: 시험앱 = { client_id: '', client_secret: '', redirect_uri: '', scope: '' };
  await test.step('웹 로그인 계정으로 로그인 후 앱 등록', async () => {
    await verify('로그인 뒤 첫 화면으로 이동한다', await 웹로그인(request, params.webLoginId, params.webLoginPassword), true, { blocker: true });
    앱 = await 시험앱등록(request);
    await verify('등록한 앱의 client_id 가 반환된다', 앱.client_id !== '', true, { blocker: true });
  });
  await test.step("code_challenge_method=plain 으로 GET /oauth/authorize 호출", async () => {
    const 화면 = await 인가화면열기(request, 앱, { code_challenge: 'qa-plain-code-verifier-0123456789-0123456789', code_challenge_method: 'plain' });
    const 코드 = await verify('plain 응답 코드가 400 으로 반환된다', 화면.status, 400);
    const 오류 = await verify('승인 양식이 없는 오류 화면이 반환된다', 화면.양식 === null && 화면.글.includes('flash-message'), true);
    await verify("응답 코드가 400 이고 승인 양식이 없는 오류 화면이 반환된다", 코드 && 오류, true);
  });
  await test.step("code_challenge_method=S256 으로 GET /oauth/authorize 호출", async () => {
    const 화면 = await 인가화면열기(request, 앱, { code_challenge: createHash('sha256').update('qa-s256-code-verifier-0123456789-0123456789').digest('base64url'), code_challenge_method: 'S256' });
    const 코드 = await verify('S256 응답 코드가 200 으로 반환된다', 화면.status, 200);
    const 승인 = await verify('승인 양식의 code_challenge_method 가 S256 으로 반환된다', 화면.양식?.code_challenge_method, 'S256');
    await verify("S256 요청의 응답 코드가 200 이고 앱 승인 양식이 반환된다", 코드 && 승인, true);
  });
});
