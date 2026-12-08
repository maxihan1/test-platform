import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-026',
  name: 'POST /api/login 을 맞는 아이디와 비밀번호로 호출 시 계정 번호와 토큰이 든 200 응답이 반환된다',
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
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('로그인 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 번호 = await verify('응답에 계정 번호가 반환된다', Number(값.accountId ?? -1) > 0, true);
    const 토큰 = await verify('응답에 토큰이 반환된다', String(값.token ?? '') !== '', true);
    await verify('계정 번호와 토큰이 든 200 응답이 반환된다', 코드 && 번호 && 토큰, true);
  });
});
