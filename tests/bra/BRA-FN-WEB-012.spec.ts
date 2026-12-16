import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭제목, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-012',
  name: '계정 만들기 화면 GET /Account/Create 호출 시 탭 제목이 "Create Account - Account Manager" 로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('계정 만들기 화면 GET /Account/Create 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Create');
    await verify('탭 제목이 "Create Account - Account Manager" 로 반환된다', 탭제목(결과.html), 'Create Account - Account Manager');
  });
});
