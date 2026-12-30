import { defineCase, test, verify } from '@platform/kit';

import { 가입계정지우기, 가입앱토큰, 가입오류코드들, 가입하기, 가짜IP } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-049',
  name: "영문자 · 숫자 · _ 밖의 글자가 든 사용자명으로 POST /api/v1/accounts 호출 시 응답 코드가 422 이고 details.username 에 ERR_INVALID 가 반환된다",
  apiDoc: 1,
  precondition: ["write:accounts 범위 앱 토큰 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request }) => {
  let 앱토큰 = '';
  let 이름 = '';
  try {
    await test.step('write:accounts 범위가 든 앱 토큰 발급', async () => {
      앱토큰 = await 가입앱토큰(request);
      await verify('앱 토큰이 반환된다', 앱토큰 !== '', true, { blocker: true });
    });
    await test.step("영문자 · 숫자 · _ 밖의 글자가 든 사용자명으로 POST /api/v1/accounts 호출", async () => {
      const 가입 = await 가입하기(request, 앱토큰, 가짜IP(), { username: 'tc_signup-가!' });
      이름 = 가입.토큰 === '' ? '' : 가입.이름;
      const 상태 = await verify('응답 코드가 422 로 반환된다', 가입.status, 422);
      const 오류 = await verify('details.username 에 ERR_INVALID 가 반환된다', 가입오류코드들(가입.body, 'username').includes('ERR_INVALID'), true);
      await verify("응답 코드가 422 이고 details.username 에 ERR_INVALID 가 반환된다", 상태 && 오류, true);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
