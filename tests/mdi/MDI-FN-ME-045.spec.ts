import { defineCase, test, verify } from '@platform/kit';

import { 가입계정지우기, 가입앱토큰, 가입이름, 가입하기, 가짜IP, 관리계정찾기 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-045',
  name: "username · email · password · agreement · locale 로 POST /api/v1/accounts 호출 시 새 사용자의 access_token 이 반환된다",
  apiDoc: 1,
  precondition: ["write:accounts 범위 앱 토큰 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin, request }) => {
  const 이름 = 가입이름();
  let 앱토큰 = '';
  try {
    await test.step('write:accounts 범위가 든 앱 토큰 발급', async () => {
      앱토큰 = await 가입앱토큰(request);
      await verify('앱 토큰이 반환된다', 앱토큰 !== '', true, { blocker: true });
    });
    await test.step("username · email · password · agreement · locale 로 POST /api/v1/accounts 호출", async () => {
      const 가입 = await 가입하기(request, 앱토큰, 가짜IP(), { username: 이름 });
      await verify('가입 응답 코드가 200 으로 반환된다', 가입.status, 200);
      await verify("새 사용자의 access_token 이 반환된다", 가입.토큰 !== '' && 가입.토큰 !== 앱토큰, true);
    });
    await test.step("어드민 키로 가입한 username 의 GET /api/v2/admin/accounts 호출", async () => {
      const 계정 = await 관리계정찾기(admin, 이름);
      await verify("가입한 계정이 승인된 상태로 반환된다", 계정?.approved, true);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
