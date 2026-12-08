import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹가입, 화면글 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-026',
  name: 'POST /Account/Create 를 이미 있는 일반 회원 아이디로 호출 시 "Username not available" 본문의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  await test.step('POST /Account/Create 를 이미 있는 일반 회원 아이디로 호출', async () => {
    const 결과 = await 웹가입(request, { UserName: params.playerId ?? '' });
    const 코드 = await verify('가입 응답 코드가 400 으로 반환된다', 결과.상태, 400);
    const 본문 = await verify('가입 응답 본문에 "Username not available" 이 반환된다', 화면글(결과.html).includes('Username not available'), true);
    await verify('"Username not available" 본문의 400 응답이 반환된다', 코드 && 본문, true);
  });
});
