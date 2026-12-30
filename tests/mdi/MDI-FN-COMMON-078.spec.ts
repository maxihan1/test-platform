import { defineCase, test, verify } from '@platform/kit';

import { 여러번부르기, 한도구간남은초, 한도읽기 } from './helpers/limit.helper.js';
import { 가입계정지우기, 가짜IP, 가짜IP머리, 신규계정가입 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-078',
  name: "한 사용자의 토큰으로 POST /api/v1/media · /api/v2/media 를 30분 안에 합쳐 30번 호출 시 30번째 호출까지 429 없이 응답이 반환된다",
  apiDoc: 1,
  precondition: ["신규 가입 계정 토큰 보유", "다른 케이스와 겹치지 않는 요청 IP"],
  params: null,
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ admin, request }) => {
  const ip = 가짜IP();
  let 이름 = '';
  let 토큰 = '';
  try {
    await test.step('앱 토큰으로 신규 계정 가입', async () => {
      const 가입 = await 신규계정가입(request);
      이름 = 가입.이름;
      토큰 = 가입.토큰;
      await verify('가입 응답 코드가 200 으로 반환된다', 가입.status, 200, { blocker: true });
    });
    await test.step("한 사용자의 토큰으로 POST /api/v1/media · /api/v2/media 를 30분 안에 합쳐 30번 호출", async () => {
      await verify('한도 구간이 6초 이상 남아 있다', (await 한도구간남은초(1800, 6)) >= 6, true, { blocker: true });
      const 셈 = await 여러번부르기('POST', (차례) => (차례 % 2 === 0 ? '/api/v1/media' : '/api/v2/media'), 가짜IP머리(ip, 토큰), 30, 5);
      await verify("30번째 호출까지 429 없이 응답이 반환된다", 셈[429] ?? 0, 0, { blocker: true });
    });
    await test.step("같은 토큰으로 POST /api/v2/media 31번째 호출", async () => {
      const 응답 = await 한도읽기(await request.post('/api/v2/media', { headers: 가짜IP머리(ip, 토큰) }));
      const 코드 = await verify('31번째 응답 코드가 429 로 반환된다', 응답.status, 429);
      const 최대 = await verify('X-RateLimit-Limit 이 30 으로 반환된다', 응답.한도, '30');
      await verify("응답 코드가 429 이고 X-RateLimit-Limit 이 30 으로 반환된다", 코드 && 최대, true);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
