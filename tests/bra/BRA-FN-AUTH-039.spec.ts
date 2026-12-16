import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 토큰본문 } from './helpers/api.helper.js';
import { 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-039',
  name: 'POST /api/serverlogin 으로 받은 서버 토큰 본문 해석 시 토큰 본문의 sharedSecret 이 공유 비밀과 같은 값으로 반환된다',
  apiDoc: 2,
  held: '판정 불가 — 버그로 보임: 서버 토큰 본문에 공유 비밀이 그대로 들어 있다',
  precondition: ['게임 서버 공유 비밀 보유'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    비밀노출: z.boolean().describe('토큰 본문의 공유 비밀 노출 여부'),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('게임 서버 토큰 발급', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('POST /api/serverlogin 으로 받은 서버 토큰 본문 해석', async () => {
    const 같음 = 토큰본문(토큰).sharedSecret === params.serverPassword;
    await verify('토큰 본문의 sharedSecret 이 공유 비밀과 같은 값으로 반환된다', 같음, expected.비밀노출);
  });
});
