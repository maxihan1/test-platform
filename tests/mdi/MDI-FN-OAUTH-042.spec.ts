import { defineCase, test, verify } from '@platform/kit';

import { 여러번부르기, 한도구간남은초 } from './helpers/limit.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-042',
  name: "같은 IP 로 client_name 이 없는 POST /api/v1/apps 를 10분 안에 5번 호출 시 5번째 호출까지 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "다른 케이스와 겹치지 않는 요청 IP"],
  params: null,
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request }) => {
  const ip = 가짜IP();
  await test.step("같은 IP 로 client_name 이 없는 POST /api/v1/apps 를 10분 안에 5번 호출", async () => {
    await verify('한도 구간이 4초 이상 남아 있다', (await 한도구간남은초(600, 4)) >= 4, true, { blocker: true });
    const 셈 = await 여러번부르기('POST', () => '/api/v1/apps', 가짜IP머리(ip), 5, 1);
    await verify("5번째 호출까지 응답 코드가 422 로 반환된다", 셈[422] ?? 0, 5, { blocker: true });
  });
  await test.step("같은 IP 로 POST /api/v1/apps 6번째 호출", async () => {
    const 응답 = await request.post('/api/v1/apps', { headers: 가짜IP머리(ip) });
    await verify("6번째 응답 코드가 429 로 반환된다", 응답.status(), 429);
  });
});
