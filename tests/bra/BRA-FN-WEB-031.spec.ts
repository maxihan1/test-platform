import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹가입, 주소경로 } from './helpers/web.helper.js';
import { 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-031',
  name: 'POST /Account/Create 를 서로 다른 비밀번호 · 확인 칸으로 호출 시 "/Account/RegisterSuccess" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('POST /Account/Create 를 서로 다른 비밀번호 · 확인 칸으로 호출', async () => {
    const 결과 = await 웹가입(request, { password: `Pw-${꼬리표()}`, repeatpassword: `Other-${꼬리표()}` });
    const 코드 = await verify('가입 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('가입 뒤 이동 주소가 /Account/RegisterSuccess 로 반환된다', 주소경로(결과.위치), '/Account/RegisterSuccess');
    await verify('"/Account/RegisterSuccess" 로 302 이동한다', 코드 && 이동, true);
  });
});
