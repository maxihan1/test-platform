import { defineCase, test, verify } from '@platform/kit';

import { 여러번부르기, 한도구간남은초, 한도읽기 } from './helpers/limit.helper.js';
import { 가짜IP, 가짜IP머리 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-077',
  name: "토큰 없이 같은 IP 로 page · max_id 가 든 요청을 15분 안에 300번 호출 시 300번째 호출까지 429 없이 응답이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "다른 케이스와 겹치지 않는 요청 IP"],
  params: null,
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request }) => {
  const ip = 가짜IP();
  await test.step("토큰 없이 같은 IP 로 page · max_id 가 든 요청을 15분 안에 300번 호출", async () => {
    await verify('한도 구간이 8초 이상 남아 있다', (await 한도구간남은초(900, 8)) >= 8, true, { blocker: true });
    const 글목록 = await 여러번부르기('GET', () => '/api/v1/timelines/public?limit=1&max_id=1', 가짜IP머리(ip), 200);
    const 프로필 = await 여러번부르기('GET', () => '/users/qa_user1/outbox?page=true', 가짜IP머리(ip), 100);
    const 글목록됨 = await verify('공개 타임라인 페이지 넘김 200번의 응답 코드가 200 으로 반환된다', 글목록[200] ?? 0, 200, { blocker: true });
    const 막힘 = await verify('프로필 글 목록 페이지 넘김 100번에 429 응답이 없다', 프로필[429] ?? 0, 0, { blocker: true });
    await verify("300번째 호출까지 429 없이 응답이 반환된다", 글목록됨 && 막힘, true);
  });
  await test.step("같은 IP 로 max_id 가 든 GET /api/v1/timelines/public 301번째 호출", async () => {
    const 응답 = await 한도읽기(await request.get('/api/v1/timelines/public?limit=1&max_id=1', { headers: 가짜IP머리(ip) }));
    const 코드 = await verify('301번째 응답 코드가 429 로 반환된다', 응답.status, 429);
    const 최대 = await verify('X-RateLimit-Limit 이 300 으로 반환된다', 응답.한도, '300');
    await verify("응답 코드가 429 이고 X-RateLimit-Limit 이 300 으로 반환된다", 코드 && 최대, true);
  });
});
