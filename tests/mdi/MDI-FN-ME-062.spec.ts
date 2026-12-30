import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-062',
  name: "Accept: application/json 으로 GET /invite/qajoinmt 호출 시 응답 코드가 200 이고 invite_code 가 qajoinmt 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "쓸 수 있는 초대 qajoinmt 등록 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("Accept: application/json 으로 GET /invite/qajoinmt 호출", async () => {
    const 응답 = await request.get('/invite/qajoinmt', { headers: { Accept: 'application/json' } });
    const 몸 = await 본문읽기(응답);
    const 코드 = await verify('응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 초대 = await verify('invite_code 가 qajoinmt 로 반환된다', 몸.invite_code, 'qajoinmt');
    await verify('instance_api_url 이 이 서버의 /api/v2/instance 주소로 반환된다', String(몸.instance_api_url), new URL('/api/v2/instance', 응답.url()).href);
    await verify("응답 코드가 200 이고 invite_code 가 qajoinmt 로 반환된다", 코드 && 초대, true);
  });
});
