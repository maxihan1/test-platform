import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임토큰받기, 토큰본문 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-008',
  name: 'POST /api/login 으로 받은 토큰 본문 해석 시 토큰의 id 가 응답의 accountId 와 같은 값으로 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 계정'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 계정번호 = -1;

  await test.step('일반 회원 계정으로 POST /api/login 호출', async () => {
    const 결과 = await 게임토큰받기(request, params.playerId ?? '', params.playerPassword ?? '');
    토큰 = 결과.토큰;
    계정번호 = 결과.계정번호;
    await verify('게임 계정 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    await verify('응답의 accountId 가 1 이상으로 반환된다', 계정번호 > 0, true, { blocker: true });
  });

  await test.step('POST /api/login 으로 받은 토큰 본문 해석', async () => {
    await verify('토큰의 id 가 응답의 accountId 와 같은 값으로 반환된다', Number(토큰본문(토큰).id), 계정번호);
  });
});
