import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서버토큰받기, 친구목록들, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디, 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-058',
  name: 'POST /api/createplayercharacter 로 캐릭터 생성 시 그 캐릭터 친구 목록의 saveData 가 빈 문자열로 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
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

    await test.step('POST /api/createplayercharacter 로 캐릭터 생성', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true);
      const 줄 = (await 친구목록들(request, 토큰)).find((f) => Number(f.playerCharacterId) === 캐릭터);
      await verify('그 캐릭터 친구 목록의 saveData 가 빈 문자열로 반환된다', 줄 === undefined ? '목록에 없음' : String(줄.saveData), '');
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
