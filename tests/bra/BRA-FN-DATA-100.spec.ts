import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';
import { 데이터호출, 서버토큰받기, 우편지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-100',
  name: 'POST /api/createmailmessage 를 글자 PlayerCharacterId 로 호출 시 응답 코드가 400 으로 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['게임 서버 토큰 발급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  let 우편 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createmailmessage 를 글자 PlayerCharacterId 로 호출', async () => {
      const 응답 = await 데이터호출(request, 토큰, '/api/createmailmessage', '{"PlayerCharacterId":"abc","SaveData":"x"}');
      if (응답.status() === 200) 우편 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
  }
});
