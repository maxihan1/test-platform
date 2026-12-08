import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 링크들, 버튼글들, 입력칸들, 태그글들, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-035',
  name: 'GET /Account/Login 호출 시 Username · Password 입력 · [Login] 버튼 · "Login" 큰 제목 · [Home] 링크가 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Account/Login 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Login');
    const 입력 = await verify('로그인 화면 입력칸이 username · password 로 반환된다', 입력칸들(결과.html).map((칸) => 칸.이름).join(', '), 'username, password');
    const 버튼 = await verify('로그인 화면에 [Login] 버튼이 반환된다', 버튼글들(결과.html).includes('Login'), true);
    const 제목 = await verify('로그인 화면 큰 제목이 "Login" 으로 반환된다', 태그글들(결과.html, 'h1').join(', '), 'Login');
    const 링크 = await verify('로그인 화면에 [Home] 링크가 반환된다', 링크들(결과.html).some((줄) => 줄.글 === 'Home'), true);
    await verify('Username · Password 입력 · [Login] 버튼 · "Login" 큰 제목 · [Home] 링크가 반환된다', 입력 && 버튼 && 제목 && 링크, true);
  });
});
