import { defineCase, test, verify } from '@platform/kit';

import { 공개설문번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-POLL-001',
  name: "minjun_dev 투표 글의 설문으로 GET /api/v1/polls/{id} 호출 시 응답에 options 가 2건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 설문 = '';
  await test.step('minjun_dev 투표 글의 설문 번호 조회', async () => {
    설문 = await 공개설문번호(request, 'minjun_dev');
    await verify('준비한 대상 번호가 조회된다', 설문 !== '', true, { blocker: true });
  });
  await test.step('minjun_dev 투표 글의 설문으로 GET /api/v1/polls/{id} 호출', async () => {
    const 응답 = await request.get(`/api/v1/polls/${설문}`);
    const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
    await verify('응답에 options 가 2건 이상 반환된다', Array.isArray(몸.options) && 몸.options.length >= 2, true);
  });
});
