import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 주소경로, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-002',
  name: 'GET /Account 호출 시 홈으로 302 이동한다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Account 호출', async () => {
    const 결과 = await 화면받기(request, '/Account');
    const 코드 = await verify('/Account 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('이동 주소가 홈(/ 또는 /Home)으로 반환된다', ['/', '/home'].includes(주소경로(결과.위치).toLowerCase()), true);
    await verify('홈으로 302 이동한다', 코드 && 이동, true);
  });
});
