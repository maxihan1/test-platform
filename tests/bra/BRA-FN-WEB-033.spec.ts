import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새아이디, 웹가입, 주소경로 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-033',
  name: 'POST /Account/Create 를 같은 이메일의 새 아이디로 호출 시 "/Account/RegisterSuccess" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['같은 이메일로 가입한 계정 1개'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  const 이메일 = `${새아이디()}@example.invalid`;

  await test.step('같은 이메일로 첫 계정 가입', async () => {
    const 첫가입 = await 웹가입(request, { Email: 이메일 });
    await verify('첫 계정 가입 뒤 이동 주소가 /Account/RegisterSuccess 로 반환된다', 주소경로(첫가입.위치), '/Account/RegisterSuccess', { blocker: true });
  });

  await test.step('POST /Account/Create 를 같은 이메일의 새 아이디로 호출', async () => {
    const 결과 = await 웹가입(request, { Email: 이메일 });
    const 코드 = await verify('둘째 가입 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('둘째 가입 뒤 이동 주소가 /Account/RegisterSuccess 로 반환된다', 주소경로(결과.위치), '/Account/RegisterSuccess');
    await verify('"/Account/RegisterSuccess" 로 302 이동한다', 코드 && 이동, true);
  });
});
