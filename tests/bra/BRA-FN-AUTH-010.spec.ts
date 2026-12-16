import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임토큰받기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-010',
  name: 'POST /api/getallplayercharacters 를 게임 계정 토큰으로 호출 시 "invalid shared secret" 본문의 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
    본문: z.string().describe('응답 본문').default('invalid shared secret'),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('일반 회원 계정으로 게임 계정 토큰 발급', async () => {
    토큰 = (await 게임토큰받기(request, params.playerId ?? '', params.playerPassword ?? '')).토큰;
    await verify('게임 계정 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('POST /api/getallplayercharacters 를 게임 계정 토큰으로 호출', async () => {
    const 응답 = await request.post('/api/getallplayercharacters', { headers: 인증머리(토큰), data: {} });
    const 코드 = await verify('캐릭터 목록 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('캐릭터 목록 응답 본문이 "invalid shared secret" 으로 반환된다', await 응답.text(), expected.본문);
    await verify('"invalid shared secret" 본문의 401 응답이 반환된다', 코드 && 본문, true);
  });
});
