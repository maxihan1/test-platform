import { defineCase, test, verify } from '@platform/kit';

import { IP차단만들기, IP차단지우기 } from './helpers/admin.helper.js';
import { 본문읽기 } from './helpers/api.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-083',
  name: "차단된 IP 로 GET /api/v2/instance · POST /api/v1/apps · GET /about 호출 시 세 응답 모두 응답 코드가 403 이고 본문이 JSON 이 아닌 글로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험용 IP 하나 no_access 차단 상태"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request }) => {
  const ip = 가짜IP();
  let 차단번호 = '';
  try {
    await test.step('시험용 IP 하나에 severity=no_access 차단 등록', async () => {
      const 차단 = await IP차단만들기(admin, { ip: `${ip}/32`, severity: 'no_access', expires_in: 86400, comment: 'qa-MDI' });
      차단번호 = 차단.id;
      await verify('차단의 severity 가 no_access 로 반환된다', 차단.body.severity, 'no_access', { blocker: true });
    });
    await test.step("차단된 IP 로 GET /api/v2/instance · POST /api/v1/apps · GET /about 호출", async () => {
      const 응답들 = [
        await request.get('/api/v2/instance', { headers: 가짜IP머리(ip) }),
        await request.post('/api/v1/apps', { headers: 가짜IP머리(ip) }),
        await request.get('/about', { headers: 가짜IP머리(ip) }),
      ];
      const 코드 = await verify('세 응답 코드가 모두 403 으로 반환된다', 응답들.map((응답) => 응답.status()).join(' · '), '403 · 403 · 403');
      const 본문들 = await Promise.all(응답들.map((응답) => 본문읽기(응답)));
      const 글 = await verify('세 응답 본문이 모두 JSON 이 아닌 글로 반환된다', 본문들.every((몸) => typeof 몸.text === 'string' && 몸.text !== ''), true);
      await verify("세 응답 모두 응답 코드가 403 이고 본문이 JSON 이 아닌 글로 반환된다", 코드 && 글, true);
    });
    await test.step("차단되지 않은 다른 IP 로 GET /api/v2/instance 호출", async () => {
      const 응답 = await request.get('/api/v2/instance', { headers: 가짜IP머리(가짜IP()) });
      await verify("차단되지 않은 IP 의 응답 코드가 200 으로 반환된다", 응답.status(), 200);
    });
  } finally {
    await IP차단지우기(admin, 차단번호);
  }
});
