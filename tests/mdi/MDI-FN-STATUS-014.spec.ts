import { defineCase, test, verify } from '@platform/kit';

import { 계정글목록 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-014',
  name: "seoyeon_books 글타래 첫 글로 GET /api/v1/statuses/{id}/context 호출 시 descendants 에 답글이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 글 = '';
  await test.step('seoyeon_books 글타래 첫 글 번호 조회', async () => {
    const 글들 = await 계정글목록(request, undefined, 'seoyeon_books');
    const 찾은 = 글들.find((g) => g.in_reply_to_id === null && g.reblog === null && Number(g.replies_count) > 0);
    글 = typeof 찾은?.id === 'string' ? 찾은.id : '';
    await verify('준비한 대상 번호가 조회된다', 글 !== '', true, { blocker: true });
  });
  await test.step('seoyeon_books 글타래 첫 글로 GET /api/v1/statuses/{id}/context 호출', async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글}/context`);
    const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
    const 답글 = Array.isArray(몸.descendants) ? 몸.descendants.length : 0;
    await verify('descendants 에 답글이 1건 이상 반환된다', 답글 >= 1, true);
  });
});
