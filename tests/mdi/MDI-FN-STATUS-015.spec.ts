import { defineCase, test, verify } from '@platform/kit';

import { 계정글목록 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-015',
  name: "minjun_dev 의 수정된 글로 GET /api/v1/statuses/{id}/history 호출 시 수정 이력이 2건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 글 = '';
  await test.step('minjun_dev 의 수정된 글 번호 조회', async () => {
    const 글들 = await 계정글목록(request, undefined, 'minjun_dev');
    const 찾은 = 글들.find((g) => typeof g.edited_at === 'string');
    글 = typeof 찾은?.id === 'string' ? 찾은.id : '';
    await verify('준비한 대상 번호가 조회된다', 글 !== '', true, { blocker: true });
  });
  await test.step('minjun_dev 의 수정된 글로 GET /api/v1/statuses/{id}/history 호출', async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글}/history`);
    const 몸 = (await 응답.json().catch(() => null)) as unknown;
    await verify('수정 이력이 2건 이상 반환된다', Array.isArray(몸) && 몸.length >= 2, true);
  });
});
