import { defineCase, test, verify } from '@platform/kit';

import { IP차단만들기, IP차단지우기 } from './helpers/admin.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-061',
  name: "가입이 막힌 IP 로 Accept: application/json 을 붙여 GET /invite/qajoinmt 호출 시 응답 코드가 403 으로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험용 IP 하나 sign_up_block 차단 상태"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request }) => {
  const ip = 가짜IP();
  let 차단번호 = '';
  try {
    await test.step('시험용 IP 하나에 severity=sign_up_block 차단 등록', async () => {
      const 차단 = await IP차단만들기(admin, { ip: `${ip}/32`, severity: 'sign_up_block', expires_in: 86400, comment: 'qa-MDI' });
      차단번호 = 차단.id;
      await verify('차단의 severity 가 sign_up_block 로 반환된다', 차단.body.severity, 'sign_up_block', { blocker: true });
    });
    await test.step("가입이 막힌 IP 로 Accept: application/json 을 붙여 GET /invite/qajoinmt 호출", async () => {
      const 응답 = await request.get('/invite/qajoinmt', { headers: { ...가짜IP머리(ip), Accept: 'application/json' } });
      await verify("응답 코드가 403 으로 반환된다", 응답.status(), 403);
    });
  } finally {
    await IP차단지우기(admin, 차단번호);
  }
});
