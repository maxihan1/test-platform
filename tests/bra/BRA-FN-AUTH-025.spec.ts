import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-025',
  name: 'POST /api/login 을 맞는 아이디와 비밀번호로 호출 시 응답 필드 이름이 accountId · token 으로 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 계정'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step('POST /api/login 을 맞는 아이디와 비밀번호로 호출', async () => {
    const 값 = await 본문읽기(await 게임로그인(request, params.playerId ?? '', params.playerPassword ?? ''));
    const 번호 = await verify('응답 필드에 accountId 가 반환된다', Object.keys(값).includes('accountId'), true);
    const 토큰 = await verify('응답 필드에 token 이 반환된다', Object.keys(값).includes('token'), true);
    await verify('응답 필드 이름이 accountId · token 으로 반환된다', 번호 && 토큰, true);
  });
});
