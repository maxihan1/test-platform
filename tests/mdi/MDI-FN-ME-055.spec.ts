import { defineCase, test, verify } from '@platform/kit';

import { 가입계정지우기, 가입앱토큰, 가입오류코드들, 가입하기, 가짜IP, 새암호 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-055',
  name: "password 73자로 POST /api/v1/accounts 호출 시 가입되지 않고 details.password 에 ERR_TOO_LONG 이 반환된다",
  apiDoc: 1,
  precondition: ["write:accounts 범위 앱 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ admin, request }) => {
  let 앱토큰 = '';
  let 이름 = '';
  try {
    await test.step('write:accounts 범위가 든 앱 토큰 발급', async () => {
      앱토큰 = await 가입앱토큰(request);
      await verify('앱 토큰이 반환된다', 앱토큰 !== '', true, { blocker: true });
    });
    await test.step("password 73자로 POST /api/v1/accounts 호출", async () => {
      const 가입 = await 가입하기(request, 앱토큰, 가짜IP(), { password: 새암호(73) });
      이름 = 가입.토큰 === '' ? '' : 가입.이름;
      const 안됨 = await verify('새 사용자의 access_token 이 반환되지 않는다', 가입.토큰 === '', true);
      const 오류 = await verify('details.password 에 ERR_TOO_LONG 이 반환된다', 가입오류코드들(가입.body, 'password').includes('ERR_TOO_LONG'), true);
      await verify("가입되지 않고 details.password 에 ERR_TOO_LONG 이 반환된다", 안됨 && 오류, true);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
