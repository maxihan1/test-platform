import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-018',
  name: 'POST /api/login 을 맞는 아이디와 비밀번호로 호출 시 응답에 "Set-Cookie" 헤더가 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 계정'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('POST /api/login 을 맞는 아이디와 비밀번호로 호출', async () => {
    const 응답 = await 게임로그인(request, params.playerId ?? '', params.playerPassword ?? '');
    await verify('로그인 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    await verify('응답에 "Set-Cookie" 헤더가 반환된다', (응답.headers()['set-cookie'] ?? '') !== '', true);
  });
});
