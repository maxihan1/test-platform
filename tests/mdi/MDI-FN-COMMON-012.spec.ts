import { defineCase, test, verify } from '@platform/kit';

import { 공개타임라인번호들 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-012',
  name: "오래된 글 번호를 min_id 로 GET /api/v1/timelines/public 호출 시 min_id 바로 다음 글부터 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "공개 글 2건 이상"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 오래된글 = '';
  let 바로다음글 = '';
  await test.step('공개 타임라인 40건 가운데 마지막 글과 그 앞 글 번호 조회', async () => {
    const 번호들 = await 공개타임라인번호들(request, 40);
    오래된글 = 번호들[번호들.length - 1] ?? '';
    바로다음글 = 번호들[번호들.length - 2] ?? '';
    await verify('준비한 대상 번호가 조회된다', [오래된글, 바로다음글].includes(''), false, { blocker: true });
  });
  await test.step("오래된 글 번호를 min_id 로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get(`/api/v1/timelines/public?min_id=${오래된글}&limit=5`);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("min_id 바로 다음 글부터 반환된다", String(목록[목록.length - 1]?.id ?? ''), 바로다음글);
  });
});
