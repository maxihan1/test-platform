import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기, 인증머리 } from './helpers/api.helper.js';
import { 가입계정지우기, 신규계정가입 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-046',
  name: "이메일 확인 전 토큰으로 GET /api/v1/accounts/verify_credentials · POST /api/v1/statuses · GET /api/v1/timelines/home 호출 시 세 응답 모두 응답 코드가 403 이고 error 가 \"Your login is missing a confirmed e-mail address\" 로 반환된다",
  apiDoc: 1,
  precondition: ["신규 가입 계정 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request }) => {
  let 이름 = '';
  let 토큰 = '';
  try {
    await test.step('앱 토큰으로 신규 계정 가입', async () => {
      const 가입 = await 신규계정가입(request);
      이름 = 가입.이름;
      토큰 = 가입.토큰;
      await verify('가입 응답 코드가 200 으로 반환된다', 가입.status, 200, { blocker: true });
    });
    await test.step("이메일 확인 전 토큰으로 GET /api/v1/accounts/verify_credentials · POST /api/v1/statuses · GET /api/v1/timelines/home 호출", async () => {
      const headers = 인증머리(토큰);
      const 응답들 = [
        await request.get('/api/v1/accounts/verify_credentials', { headers }),
        await request.post('/api/v1/statuses', { headers, data: { status: 'qa-이메일 확인 전 글쓰기', visibility: 'direct' } }),
        await request.get('/api/v1/timelines/home', { headers }),
      ];
      const 코드 = await verify('세 응답 코드가 모두 403 으로 반환된다', 응답들.map((응답) => 응답.status()).join(' · '), '403 · 403 · 403');
      const 본문들 = await Promise.all(응답들.map((응답) => 본문읽기(응답)));
      const 오류 = await verify('세 응답의 error 가 모두 "Your login is missing a confirmed e-mail address" 로 반환된다', 본문들.every((몸) => 몸.error === 'Your login is missing a confirmed e-mail address'), true);
      await verify("세 응답 모두 응답 코드가 403 이고 error 가 \"Your login is missing a confirmed e-mail address\" 로 반환된다", 코드 && 오류, true);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
