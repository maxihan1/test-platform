import { defineCase, test, verify } from '@platform/kit';

import { 계정글목록 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-113',
  name: "공개 글 번호로 GET /api/v1/statuses/{id}/card 호출 시 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  let 글 = '';
  await test.step('hana_photo 공개 글 번호 조회', async () => {
    const 글들 = await 계정글목록(request, undefined, 'hana_photo');
    const 찾은 = 글들.find((g) => g.visibility === 'public' && g.reblog === null);
    글 = typeof 찾은?.id === 'string' ? 찾은.id : '';
    await verify('준비한 대상 번호가 조회된다', 글 !== '', true, { blocker: true });
  });
  await test.step('공개 글 번호로 GET /api/v1/statuses/{id}/card 호출', async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글}/card`);
    const 글자 = await 응답.text();
    const 코드 = await verify('card 조회 응답 코드가 404 로 반환된다', 응답.status(), 404);
    const 화면 = await verify('본문이 JSON 이 아닌 HTML 로 반환된다', /^\s*<(!DOCTYPE html|html)/i.test(글자), true);
    await verify('응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다', 코드 && 화면, true);
  });
});
