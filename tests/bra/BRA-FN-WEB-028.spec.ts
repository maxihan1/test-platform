import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새아이디, 웹가입, 주소경로 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-028',
  name: 'POST /Account/Create 를 특수문자가 든 120자 아이디로 호출 시 "/Account/RegisterSuccess" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({
    아이디글자수: z.number().int().min(20).max(200).describe('가입할 아이디 글자 수 — 20~200 이면 같은 결과').default(120),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  await test.step('POST /Account/Create 를 특수문자가 든 120자 아이디로 호출', async () => {
    const 앞 = 새아이디();
    const 아이디 = `${앞}${'!@#$%^&*()'.repeat(Math.ceil(params.아이디글자수 / 10))}`.slice(0, params.아이디글자수);
    await verify('가입할 아이디가 특수문자를 담아 정한 글자 수로 만들어진다', 아이디.length === params.아이디글자수 && 아이디.startsWith(앞) && /[!@#$%^&*()]/.test(아이디), true, { blocker: true });
    const 결과 = await 웹가입(request, { UserName: 아이디 });
    const 코드 = await verify('가입 응답 코드가 302 로 반환된다', 결과.상태, 302);
    const 이동 = await verify('가입 뒤 이동 주소가 /Account/RegisterSuccess 로 반환된다', 주소경로(결과.위치), '/Account/RegisterSuccess');
    await verify('"/Account/RegisterSuccess" 로 302 이동한다', 코드 && 이동, true);
  });
});
