import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 링크들, 화면글, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-022',
  name: '홈 화면 GET / 의 하단 읽기 시 "© 2023 - AccountService - Privacy" 하단 문구와 [Privacy] 링크가 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('홈 화면 GET / 의 하단 읽기', async () => {
    const 홈 = await 화면받기(request, '/');
    const 문구 = await verify('하단에 "© 2023 - AccountService - Privacy" 문구가 반환된다', 화면글(홈.html).includes('© 2023 - AccountService - Privacy'), true);
    const 링크 = await verify('[Privacy] 링크 주소가 /Home/Privacy 로 반환된다', 링크들(홈.html).find((줄) => 줄.글 === 'Privacy')?.주소, '/Home/Privacy');
    await verify('"© 2023 - AccountService - Privacy" 하단 문구와 [Privacy] 링크가 반환된다', 문구 && 링크, true);
  });
});
