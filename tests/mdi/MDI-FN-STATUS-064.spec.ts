import { defineCase, test, verify } from '@platform/kit';

import { 계정글목록, 글조회 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-064',
  name: "공개 글로 GET /api/v1/statuses/{id} 호출 시 글 객체에 quote_approval 과 quotes_count 가 반환된다",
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
  await test.step('공개 글로 GET /api/v1/statuses/{id} 호출', async () => {
    const 조회 = await 글조회(request, undefined, 글);
    const 범위 = await verify('글 객체에 quote_approval 이 반환된다', typeof 조회.body.quote_approval === 'object' && 조회.body.quote_approval !== null, true);
    const 횟수 = await verify('글 객체에 quotes_count 가 반환된다', typeof 조회.body.quotes_count === 'number', true);
    await verify('글 객체에 quote_approval 과 quotes_count 가 반환된다', 범위 && 횟수, true);
  });
});
