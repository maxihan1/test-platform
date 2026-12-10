import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서버토큰받기, 없는번호, 친구목록들, 친구목록저장, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-055',
  name: 'POST /api/savefriendlist 로 친구 목록 저장 데이터 변경 시 변경한 저장 데이터가 친구 목록에 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 캐릭터 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 캐릭터 생성', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      await verify('"qa-" 캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/savefriendlist 로 친구 목록 저장 데이터 변경', async () => {
      const 바꾼데이터 = JSON.stringify({ PlayerCharacterId: 캐릭터, PlayerIdList: [], Memo: 새아이디() });
      const 응답 = await 친구목록저장(request, 토큰, 캐릭터, 바꾼데이터);
      await verify('친구 목록 저장 응답 코드가 200 으로 반환된다', 응답.status(), 200);
      const 줄 = (await 친구목록들(request, 토큰)).find((f) => Number(f.playerCharacterId) === 캐릭터);
      await verify('변경한 저장 데이터가 친구 목록에 반환된다', String(줄?.saveData ?? '목록에 없음'), 바꾼데이터);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
