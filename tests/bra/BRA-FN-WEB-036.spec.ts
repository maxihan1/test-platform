import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 주소경로, 웹로그인 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-036',
  name: 'POST /Account/Login 을 맞는 아이디와 비밀번호로 호출 시 "/Account/Dashboard" 로 302 이동한다',
  apiDoc: 2,
  precondition: ['일반 회원 계정'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(302),
    이동주소: z.string().describe('로그인 뒤 이동 주소').default('/Account/Dashboard'),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('POST /Account/Login 을 맞는 아이디와 비밀번호로 호출', async () => {
    const 결과 = await 웹로그인(request, params.playerId ?? '', params.playerPassword ?? '');
    const 코드 = await verify('로그인 응답 코드가 302 로 반환된다', 결과.상태, expected.응답코드);
    const 이동 = await verify('이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(결과.위치), expected.이동주소);
    await verify('"/Account/Dashboard" 로 302 이동한다', 코드 && 이동, true);
  });
});
