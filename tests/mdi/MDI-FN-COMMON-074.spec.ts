import { defineCase, test, verify } from '@platform/kit';

import { 여러번부르기, 한도구간남은초, 한도읽기 } from './helpers/limit.helper.js';
import type { 한도응답 } from './helpers/limit.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-074',
  name: "토큰 없이 같은 IP 로 GET /api/v1/instance/rules 를 5분 안에 300번 호출 시 300번째 호출까지 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "다른 케이스와 겹치지 않는 요청 IP"],
  params: null,
  expected: null,
  techniques: ['경계값 분석', '동등 분할'],
});

test(spec, async ({ request }) => {
  const ip = 가짜IP();
  let 한도: 한도응답 | undefined;
  await test.step("토큰 없이 같은 IP 로 GET /api/v1/instance/rules 를 5분 안에 300번 호출", async () => {
    await verify('한도 구간이 8초 이상 남아 있다', (await 한도구간남은초(300, 8)) >= 8, true, { blocker: true });
    const 셈 = await 여러번부르기('GET', () => '/api/v1/instance/rules', 가짜IP머리(ip), 300);
    await verify("300번째 호출까지 응답 코드가 200 으로 반환된다", 셈[200] ?? 0, 300, { blocker: true });
  });
  await test.step("같은 IP 로 GET /api/v1/instance/rules 301번째 호출", async () => {
    const 응답 = await 한도읽기(await request.get('/api/v1/instance/rules', { headers: 가짜IP머리(ip) }));
    한도 = 응답;
    const 코드 = await verify('301번째 응답 코드가 429 로 반환된다', 응답.status, 429);
    const 오류 = await verify('301번째 응답의 error 가 "요청 횟수 제한에 도달했습니다" 로 반환된다', 응답.오류, '요청 횟수 제한에 도달했습니다');
    await verify("응답 코드가 429 이고 error 가 \"요청 횟수 제한에 도달했습니다\" 로 반환된다", 코드 && 오류, true);
  });
  await test.step("한도를 넘은 301번째 응답의 X-RateLimit 헤더 조회", async () => {
    const 최대 = await verify('X-RateLimit-Limit 이 300 으로 반환된다', 한도?.한도, '300');
    const 남은 = await verify('X-RateLimit-Remaining 이 0 으로 반환된다', 한도?.남은수, '0');
    const 뒤 = (Date.parse(한도?.초기화 ?? '') - Date.now()) / 1000;
    const 초기화 = await verify('X-RateLimit-Reset 이 지금부터 5분 안의 시각으로 반환된다', 뒤 > -10 && 뒤 <= 310, true);
    await verify("X-RateLimit-Limit 이 300 · X-RateLimit-Remaining 이 0 이고 X-RateLimit-Reset 이 5분 안의 시각으로 반환된다", 최대 && 남은 && 초기화, true);
  });
});
