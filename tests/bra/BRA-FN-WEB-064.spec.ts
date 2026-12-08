import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭제목, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-064',
  name: 'GET /Account/Details/1 을 쿠키 없이 호출 시 탭 제목 "Details - Account Manager" 화면이 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Account/Details/1 을 쿠키 없이 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Details/1');
    const 코드 = await verify('계정 상세 응답 코드가 200 으로 반환된다', 결과.상태, 200);
    const 제목 = await verify('계정 상세 탭 제목이 "Details - Account Manager" 로 반환된다', 탭제목(결과.html), 'Details - Account Manager');
    await verify('탭 제목 "Details - Account Manager" 화면이 200 으로 반환된다', 코드 && 제목, true);
  });
});
