import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹로그인, 태그글들 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-037',
  name: 'POST /Account/Login?page=1 을 맞는 아이디와 비밀번호로 호출 시 "Login" 큰 제목의 로그인 화면이 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 계정'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  await test.step('POST /Account/Login?page=1 을 맞는 아이디와 비밀번호로 호출', async () => {
    const 결과 = await 웹로그인(request, params.playerId ?? '', params.playerPassword ?? '', '?page=1');
    const 코드 = await verify('로그인 응답 코드가 200 으로 반환된다', 결과.상태, 200);
    const 제목 = await verify('로그인 화면 큰 제목이 "Login" 으로 반환된다', 태그글들(결과.html, 'h1').join(', '), 'Login');
    await verify('"Login" 큰 제목의 로그인 화면이 200 으로 반환된다', 코드 && 제목, true);
  });
});
