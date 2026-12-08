import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정캐릭터목록, 서버토큰받기, 없는번호, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-035',
  name: 'POST /api/createplayercharacter 를 없는 계정 번호로 호출 시 그 계정 번호의 캐릭터 목록에 만든 캐릭터가 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 토큰 발급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  const 계정번호 = 없는번호();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createplayercharacter 를 없는 계정 번호로 호출', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      const 있음 = (await 계정캐릭터목록(request, 토큰, 계정번호)).some((c) => Number(c.id) === 캐릭터);
      await verify('그 계정 번호의 캐릭터 목록에 만든 캐릭터가 반환된다', 있음, true);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
