import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹가입 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-034',
  name: 'POST /Account/Create 를 위조 방지 토큰 없이 호출 시 응답 코드가 400 으로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('POST /Account/Create 를 위조 방지 토큰 없이 호출', async () => {
    const 결과 = await 웹가입(request, {}, false);
    await verify('응답 코드가 400 으로 반환된다', 결과.상태, 400);
  });
});
