import { defineCase, test, verify } from '@platform/kit';

import { IP차단만들기, IP차단지우기 } from './helpers/admin.helper.js';
import { 가입계정지우기, 가입앱토큰, 가입하기, 가짜IP } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-060',
  name: "가입이 막힌 IP 로 POST /api/v1/accounts 호출 시 응답 코드가 403 으로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "write:accounts 범위 앱 토큰 보유", "시험용 IP 하나 sign_up_block 차단 상태"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request }) => {
  const ip = 가짜IP();
  let 차단번호 = '';
  let 앱토큰 = '';
  let 이름 = '';
  try {
    await test.step('write:accounts 범위가 든 앱 토큰 발급', async () => {
      앱토큰 = await 가입앱토큰(request);
      await verify('앱 토큰이 반환된다', 앱토큰 !== '', true, { blocker: true });
    });
    await test.step('시험용 IP 하나에 severity=sign_up_block 차단 등록', async () => {
      const 차단 = await IP차단만들기(admin, { ip: `${ip}/32`, severity: 'sign_up_block', expires_in: 86400, comment: 'qa-MDI' });
      차단번호 = 차단.id;
      await verify('차단의 severity 가 sign_up_block 로 반환된다', 차단.body.severity, 'sign_up_block', { blocker: true });
    });
    await test.step("가입이 막힌 IP 로 POST /api/v1/accounts 호출", async () => {
      const 가입 = await 가입하기(request, 앱토큰, ip);
      이름 = 가입.토큰 === '' ? '' : 가입.이름;
      await verify("응답 코드가 403 으로 반환된다", 가입.status, 403);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
    await IP차단지우기(admin, 차단번호);
  }
});
