import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 주소경로, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-007',
  name: 'GET /Account/ChangePassword 를 쿠키 없이 호출 시 "/Home?ReturnUrl=/Account/ChangePassword" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Account/ChangePassword 를 쿠키 없이 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/ChangePassword');
    const 코드 = await verify('/Account/ChangePassword 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동주소 = new URL(주소경로(결과.위치), 'http://x');
    const 홈 = await verify('이동 주소가 /Home 으로 반환된다', 이동주소.pathname.toLowerCase(), '/home');
    const 원래 = await verify('ReturnUrl 이 원래 주소 /Account/ChangePassword 로 반환된다', 이동주소.searchParams.get('ReturnUrl'), '/Account/ChangePassword');
    await verify('"/Home?ReturnUrl=/Account/ChangePassword" 로 302 이동한다', 코드 && 홈 && 원래, true);
  });
});
