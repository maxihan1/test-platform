import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 버튼글들, 입력칸들, 태그글들, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-025',
  name: 'GET /Account/Create 호출 시 UserName · Email · Password · Repeat Password 입력과 [Create] · [Back to Login] 버튼이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('GET /Account/Create 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Create');
    const 칸들 = 입력칸들(결과.html).map((칸) => 칸.이름);
    const 입력 = await verify('계정 만들기 화면 입력칸이 UserName · Email · password · repeatpassword 로 반환된다', 칸들.join(', '), 'UserName, Email, password, repeatpassword');
    const 라벨 = await verify('입력칸 라벨이 UserName · Email · Password · Repeat Password 로 반환된다', 태그글들(결과.html, 'label').join(', '), 'UserName, Email, Password, Repeat Password');
    await verify('계정 만들기 화면에 Phone 입력칸이 반환되지 않는다', 칸들.includes('Phone'), false);
    const 만들기 = await verify('계정 만들기 화면에 [Create] 버튼이 반환된다', 버튼글들(결과.html).includes('Create'), true);
    const 돌아가기 = await verify('계정 만들기 화면에 [Back to Login] 버튼이 반환된다', 버튼글들(결과.html).includes('Back to Login'), true);
    await verify('UserName · Email · Password · Repeat Password 입력과 [Create] · [Back to Login] 버튼이 반환된다', 입력 && 라벨 && 만들기 && 돌아가기, true);
  });
});
