import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서버토큰받기, 없는번호, 친구목록들, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-056',
  name: 'POST /api/getfriendlists 호출 시 두 캐릭터의 친구 목록이 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터 2명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 첫캐릭터 = -1;
  let 둘째캐릭터 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 캐릭터 2명 생성', async () => {
      첫캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      둘째캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      const 첫 = await verify('첫 "qa-" 캐릭터 번호가 응답에 반환된다', 첫캐릭터 > 0, true, { blocker: true });
      const 둘째 = await verify('둘째 "qa-" 캐릭터 번호가 응답에 반환된다', 둘째캐릭터 > 0, true, { blocker: true });
      await verify('"qa-" 캐릭터 2명이 생성된다', 첫 && 둘째, true, { blocker: true });
    });

    await test.step('POST /api/getfriendlists 호출', async () => {
      const 캐릭터들 = (await 친구목록들(request, 토큰)).map((f) => Number(f.playerCharacterId));
      const 첫 = await verify('첫 캐릭터의 친구 목록이 반환된다', 캐릭터들.includes(첫캐릭터), true);
      const 둘째 = await verify('둘째 캐릭터의 친구 목록이 반환된다', 캐릭터들.includes(둘째캐릭터), true);
      await verify('두 캐릭터의 친구 목록이 반환된다', 첫 && 둘째, true);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 첫캐릭터);
    await 캐릭터지우기(request, 토큰, 둘째캐릭터);
  }
});
