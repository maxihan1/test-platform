import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-014',
  name: "토큰 없이 yuna_locked 의 GET /api/v1/accounts/{id}/statuses 호출 시 팔로워만 공개 글이 반환되지 않는다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 계정 = '';
  await test.step('yuna_locked 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'yuna_locked');
    await verify('yuna_locked 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("토큰 없이 yuna_locked 의 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses`);
    const 목록 = (await 응답.json()) as { visibility?: unknown }[];
    await verify("팔로워만 공개 글이 반환되지 않는다", 목록.some((글) => 글.visibility === 'private'), false);
  });
});
