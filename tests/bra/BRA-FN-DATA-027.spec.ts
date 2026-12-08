import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정캐릭터목록, 서버토큰받기, 친구목록들, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디, 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-027',
  name: 'POST /api/deleteplayercharacter 로 그 캐릭터 삭제 시 그 캐릭터와 친구 목록이 목록에 반환되지 않는다',
  apiDoc: 2,
  precondition: ['일회용 계정의 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 토큰 = '';
  let 계정번호 = -1;
  let 캐릭터 = -1;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
    });

    await test.step('일회용 계정 번호와 게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('일회용 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('일회용 계정에 캐릭터 생성', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
      const 있음 = (await 계정캐릭터목록(request, 토큰, 계정번호)).some((c) => Number(c.id) === 캐릭터);
      await verify('그 캐릭터가 캐릭터 목록에 조회된다', 있음, true, { blocker: true });
      const 친구 = (await 친구목록들(request, 토큰)).some((f) => Number(f.playerCharacterId) === 캐릭터);
      await verify('그 캐릭터의 친구 목록이 반환된다', 친구, true, { blocker: true });
    });

    await test.step('POST /api/deleteplayercharacter 로 그 캐릭터 삭제', async () => {
      const 번호 = 캐릭터;
      const 응답 = await 캐릭터지우기(request, 토큰, 번호);
      await verify('캐릭터 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), expected.응답코드);
      캐릭터 = -1;
      const 남은캐릭터 = (await 계정캐릭터목록(request, 토큰, 계정번호)).some((c) => Number(c.id) === 번호);
      const 캐릭터없음 = await verify('그 캐릭터가 캐릭터 목록에 반환되지 않는다', 남은캐릭터, false);
      const 남은친구 = (await 친구목록들(request, 토큰)).some((f) => Number(f.playerCharacterId) === 번호);
      const 친구없음 = await verify('그 캐릭터의 친구 목록이 친구 목록에 반환되지 않는다', 남은친구, false);
      await verify('그 캐릭터와 친구 목록이 목록에 반환되지 않는다', 캐릭터없음 && 친구없음, true);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
