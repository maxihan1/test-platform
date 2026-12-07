import { defineCase, test, verify } from '@platform/kit';

import { 공개설문번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-POLL-003',
  name: "토큰 없이 POST /api/v1/polls/{id}/votes 호출 시 응답 코드가 401 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "공개 설문 글 1건 이상"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 설문번호 = '';
  await test.step("공개 설문 번호 조회", async () => {
    설문번호 = await 공개설문번호(request);
    await verify('준비한 대상 번호가 조회된다', [설문번호].includes(''), false, { blocker: true });
  });
  await test.step("토큰 없이 POST /api/v1/polls/{id}/votes 호출", async () => {
    const 응답 = await request.post(`/api/v1/polls/${설문번호}/votes`);
    await verify("응답 코드가 401 로 반환된다", 응답.status(), 401);
  });
});
