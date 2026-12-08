import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 태그글들, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-009',
  name: 'GET /Home/Privacy 호출 시 "Use this page to detail your site\'s privacy policy." 문구가 곧은 따옴표로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Home/Privacy 호출', async () => {
    const 결과 = await 화면받기(request, '/Home/Privacy');
    await verify('"Use this page to detail your site\'s privacy policy." 문구가 곧은 따옴표로 반환된다', 태그글들(결과.html, 'p').includes("Use this page to detail your site's privacy policy."), true);
  });
});
