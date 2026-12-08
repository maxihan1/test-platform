import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭제목, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-019',
  name: '개인정보 화면 GET /Home/Privacy 호출 시 탭 제목이 "Privacy Policy - Account Manager" 로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('개인정보 화면 GET /Home/Privacy 호출', async () => {
    const 결과 = await 화면받기(request, '/Home/Privacy');
    await verify('탭 제목이 "Privacy Policy - Account Manager" 로 반환된다', 탭제목(결과.html), 'Privacy Policy - Account Manager');
  });
});
