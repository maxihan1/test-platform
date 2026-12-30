import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹로그인, 인가화면열기 } from './helpers/oauth.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-049',
  name: "등록하지 않은 client_id 로 GET /oauth/authorize 호출 시 응답 코드가 401 이고 승인 양식이 없는 오류 화면이 반환된다",
  apiDoc: 1,
  precondition: ["웹 로그인 계정으로 로그인한 세션 보유"],
  params: z.object({
    webLoginId: z.string().describe('웹 로그인 계정 아이디').optional().meta({ secret: true, account: '웹 로그인 계정' }),
    webLoginPassword: z.string().describe('웹 로그인 계정 암호').optional().meta({ secret: true, account: '웹 로그인 계정' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step('웹 로그인 계정으로 로그인', async () => {
    await verify('로그인 뒤 첫 화면으로 이동한다', await 웹로그인(request, params.webLoginId, params.webLoginPassword), true, { blocker: true });
  });
  await test.step("등록하지 않은 client_id 로 GET /oauth/authorize 호출", async () => {
    const 화면 = await 인가화면열기(request, { client_id: 'qa-no-such-client', redirect_uri: 'https://qa.example/callback', scope: 'read' });
    const 코드 = await verify('응답 코드가 401 로 반환된다', 화면.status, 401);
    const 오류 = await verify('승인 양식이 없는 오류 화면이 반환된다', 화면.양식 === null && 화면.글.includes('flash-message'), true);
    await verify("응답 코드가 401 이고 승인 양식이 없는 오류 화면이 반환된다", 코드 && 오류, true);
  });
});
