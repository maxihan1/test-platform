import { defineCase, test, verify } from '@platform/kit';

import { 시드컬렉션번호 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-027',
  name: "hana_photo 컬렉션으로 GET /api/v1_alpha/collections/{id} 호출 시 옛 경로 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 번호 = '';
  await test.step("hana_photo 의 QA 빠지기 시험 컬렉션 번호 조회", async () => {
    번호 = await 시드컬렉션번호(request, 'hana_photo', 'QA 빠지기 시험');
    await verify('QA 빠지기 시험 컬렉션 번호가 조회된다', 번호 === '', false, { blocker: true });
  });
  await test.step("hana_photo 컬렉션으로 GET /api/v1_alpha/collections/{id} 호출", async () => {
    const 응답 = await request.get(`/api/v1_alpha/collections/${번호}`);
    await verify("옛 경로 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
