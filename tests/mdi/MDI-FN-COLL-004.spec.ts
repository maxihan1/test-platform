import { defineCase, test, verify } from '@platform/kit';

import { 줄목록 } from './helpers/api.helper.js';
import { 시드컬렉션번호, 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-004',
  name: "hana_photo 의 QA 빠지기 시험 컬렉션으로 토큰 없이 GET /api/v1/collections/{id} 호출 시 응답에 컬렉션과 구성 계정이 반환된다",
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
  await test.step("hana_photo 의 QA 빠지기 시험 컬렉션으로 토큰 없이 GET /api/v1/collections/{id} 호출", async () => {
    const 받은 = await 응답읽기(await request.get(`/api/v1/collections/${번호}`));
    const 컬렉션 = 받은.body.collection as Record<string, unknown> | undefined;
    const 있다 = await verify('컬렉션 번호가 요청한 번호로 반환된다', 컬렉션?.id, 번호);
    const 계정 = await verify('구성 계정이 1건 이상 반환된다', 줄목록({ items: 받은.body.accounts }).length >= 1, true);
    await verify("응답에 컬렉션과 구성 계정이 반환된다", 있다 && 계정, true);
  });
});
