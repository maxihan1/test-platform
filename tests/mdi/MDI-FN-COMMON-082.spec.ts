import { defineCase, test, verify } from '@platform/kit';

import { 여러번부르기, 한도구간남은초, 한도읽기 } from './helpers/limit.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-082',
  name: "토큰 없이 같은 IP 로 POST /api/v1/emails/confirmations 를 5분 안에 25번 호출 시 25번째 호출까지 응답 코드가 401 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "다른 케이스와 겹치지 않는 요청 IP"],
  params: null,
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request }) => {
  const ip = 가짜IP();
  await test.step("토큰 없이 같은 IP 로 POST /api/v1/emails/confirmations 를 5분 안에 25번 호출", async () => {
    await verify('한도 구간이 6초 이상 남아 있다', (await 한도구간남은초(300, 6)) >= 6, true, { blocker: true });
    const 셈 = await 여러번부르기('POST', () => '/api/v1/emails/confirmations', 가짜IP머리(ip), 25, 5);
    await verify("25번째 호출까지 응답 코드가 401 로 반환된다", 셈[401] ?? 0, 25, { blocker: true });
  });
  await test.step("같은 IP 로 POST /api/v1/emails/confirmations 26번째 호출", async () => {
    const 응답 = await 한도읽기(await request.post('/api/v1/emails/confirmations', { headers: 가짜IP머리(ip) }));
    const 코드 = await verify('26번째 응답 코드가 429 로 반환된다', 응답.status, 429);
    const 최대 = await verify('X-RateLimit-Limit 이 25 로 반환된다', 응답.한도, '25');
    await verify("응답 코드가 429 이고 X-RateLimit-Limit 이 25 로 반환된다", 코드 && 최대, true);
  });
});
