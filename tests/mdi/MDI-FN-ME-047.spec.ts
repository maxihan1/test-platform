import { defineCase, test, verify } from '@platform/kit';

import { 인증머리 } from './helpers/api.helper.js';
import { 가입계정지우기, 신규계정가입 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-047',
  name: "이메일 확인 전 토큰으로 GET /api/v1/emails/check_confirmation 호출 시 응답 본문이 false 하나로 반환된다",
  apiDoc: 1,
  precondition: ["신규 가입 계정 토큰 보유"],
  params: null,
  expected: null,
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
    await test.step("이메일 확인 전 토큰으로 GET /api/v1/emails/check_confirmation 호출", async () => {
      const 응답 = await request.get('/api/v1/emails/check_confirmation', { headers: 인증머리(토큰) });
      await verify("응답 본문이 false 하나로 반환된다", (await 응답.text()).trim(), 'false');
    });
    await test.step("이메일 확인 전 토큰으로 POST /api/v1/emails/confirmations 호출", async () => {
      const 응답 = await request.post('/api/v1/emails/confirmations', { headers: 인증머리(토큰) });
      await verify("확인 메일 재전송 응답 코드가 200 으로 반환된다", 응답.status(), 200);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
