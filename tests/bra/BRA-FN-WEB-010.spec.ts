import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면글, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-010',
  name: 'GET /Home/Error 호출 시 오류 화면이 200 응답으로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Home/Error 호출', async () => {
    const 결과 = await 화면받기(request, '/Home/Error');
    const 코드 = await verify('오류 화면 응답 코드가 200 으로 반환된다', 결과.상태, 200);
    const 오류 = await verify('오류 화면에 "Error" 글이 반환된다', 화면글(결과.html).includes('Error'), true);
    await verify('오류 화면이 200 응답으로 반환된다', 코드 && 오류, true);
  });
});
