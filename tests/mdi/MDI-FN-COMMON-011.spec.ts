import { defineCase, test, verify } from '@platform/kit';

import { 번호비교, 공개타임라인번호들 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-011',
  name: "오래된 글 번호를 since_id 로 GET /api/v1/timelines/public 호출 시 모든 글의 id 가 since_id 보다 크게 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "공개 글 2건 이상"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 오래된글 = '';
  await test.step('공개 타임라인 40건 가운데 마지막 글 번호 조회', async () => {
    const 번호들 = await 공개타임라인번호들(request, 40);
    오래된글 = 번호들[번호들.length - 1] ?? '';
    await verify('준비한 대상 번호가 조회된다', 오래된글 === '', false, { blocker: true });
  });
  await test.step("오래된 글 번호를 since_id 로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get(`/api/v1/timelines/public?since_id=${오래된글}`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify('since_id 로 조회한 글이 1건 이상 반환된다', 목록.length >= 1, true, { blocker: true });
    await verify("모든 글의 id 가 since_id 보다 크게 반환된다", 목록.every((글) => 번호비교(String(글.id), 오래된글) > 0), true);
  });
});
