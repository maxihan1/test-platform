import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 버튼글들, 입력칸들, 태그글들, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-001',
  name: 'GET / 호출 시 "AnyMMO Account" 큰 제목과 Username · Password 입력 · [Login] 버튼 · "or" · [Create Account] 버튼이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET / 호출', async () => {
    const 홈 = await 화면받기(request, '/');
    const 제목 = await verify('홈 화면 큰 제목이 "AnyMMO Account" 로 반환된다', 태그글들(홈.html, 'h1').join(', '), 'AnyMMO Account');
    const 입력 = await verify('홈 화면 입력칸이 username · password 로 반환된다', 입력칸들(홈.html).map((칸) => 칸.이름).join(', '), 'username, password');
    const 로그인 = await verify('홈 화면에 [Login] 버튼이 반환된다', 버튼글들(홈.html).includes('Login'), true);
    const 또는 = await verify('홈 화면에 "or" 문구가 반환된다', 태그글들(홈.html, 'p').includes('or'), true);
    const 가입 = await verify('홈 화면에 [Create Account] 버튼이 반환된다', 버튼글들(홈.html).includes('Create Account'), true);
    await verify('"AnyMMO Account" 큰 제목과 Username · Password 입력 · [Login] 버튼 · "or" · [Create Account] 버튼이 반환된다', 제목 && 입력 && 로그인 && 또는 && 가입, true);
  });

  await test.step('GET /Home 호출', async () => {
    const 홈 = await 화면받기(request, '/Home');
    const 제목 = await verify('/Home 화면 큰 제목이 "AnyMMO Account" 로 반환된다', 태그글들(홈.html, 'h1').join(', '), 'AnyMMO Account');
    const 입력 = await verify('/Home 화면 입력칸이 username · password 로 반환된다', 입력칸들(홈.html).map((칸) => 칸.이름).join(', '), 'username, password');
    const 로그인 = await verify('/Home 화면에 [Login] 버튼이 반환된다', 버튼글들(홈.html).includes('Login'), true);
    const 또는 = await verify('/Home 화면에 "or" 문구가 반환된다', 태그글들(홈.html, 'p').includes('or'), true);
    const 가입 = await verify('/Home 화면에 [Create Account] 버튼이 반환된다', 버튼글들(홈.html).includes('Create Account'), true);
    await verify('/Home 화면도 홈과 같은 제목 · 입력칸 · 버튼으로 반환된다', 제목 && 입력 && 로그인 && 또는 && 가입, true);
  });
});
