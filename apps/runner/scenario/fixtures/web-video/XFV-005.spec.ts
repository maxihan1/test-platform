// 웹 실패 영상 실측용 가짜 API 케이스. 화면을 열지 않고 Fail 로 끝난다. 빈 화면 영상은 남지 않아야 한다 (apps/runner/scenario/web-video.test.ts)

import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'XFV-005',
  name: '화면 없이 값이 기대와 달라 Fail 이다',
  precondition: [],
  params: null,
  expected: null,
  platforms: ['desktop'],
});

test(spec, async () => {
  await test.step('값을 비교한다', async () => {
    await verify('응답 코드가 200 이다', 500, 200);
  });
});
