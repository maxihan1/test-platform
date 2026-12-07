import { defineCase, test, verify } from '@platform/kit';

import { 계정글목록 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-006',
  name: "공개 글 두 번호를 id[]= 로 GET /api/v1/statuses 호출 시 글 2건이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 번호들: string[] = [];
  await test.step('hana_photo 공개 글 두 번호 조회', async () => {
    const 글들 = await 계정글목록(request, undefined, 'hana_photo');
    번호들 = 글들.filter((g) => g.visibility === 'public' && typeof g.id === 'string').map((g) => String(g.id)).slice(0, 2);
    await verify('준비한 글 번호가 2건 조회된다', 번호들.length, 2, { blocker: true });
  });
  await test.step('공개 글 두 번호를 id[]= 로 GET /api/v1/statuses 호출', async () => {
    const 응답 = await request.get(`/api/v1/statuses?${번호들.map((n) => `id[]=${n}`).join('&')}`);
    const 몸 = (await 응답.json().catch(() => null)) as unknown;
    await verify('글 2건이 반환된다', Array.isArray(몸) ? 몸.length : -1, 2);
  });
});
