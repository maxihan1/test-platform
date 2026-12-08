import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 버튼글들, 태그글들, 화면글, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-003',
  name: 'GET /Account/RegisterSuccess 호출 시 "Success" 큰 제목 · "You have successfully registered. You may now login." 안내 · [Proceed to Login] 버튼이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Account/RegisterSuccess 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/RegisterSuccess');
    const 제목 = await verify('가입 완료 화면 큰 제목이 "Success" 로 반환된다', 태그글들(결과.html, 'h1').join(', '), 'Success');
    const 안내 = await verify('가입 완료 화면에 "You have successfully registered. You may now login." 안내가 반환된다', 화면글(결과.html).includes('You have successfully registered. You may now login.'), true);
    const 버튼 = await verify('가입 완료 화면에 [Proceed to Login] 버튼이 반환된다', 버튼글들(결과.html).includes('Proceed to Login'), true);
    await verify('"Success" 큰 제목 · "You have successfully registered. You may now login." 안내 · [Proceed to Login] 버튼이 반환된다', 제목 && 안내 && 버튼, true);
  });
});
