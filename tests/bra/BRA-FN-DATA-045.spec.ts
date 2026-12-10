import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정캐릭터찾기 } from './helpers/api.helper.js';
import { 계정캐릭터목록, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-045',
  name: 'POST /api/getplayercharacters 를 두 번째 플레이어 계정 번호로 호출 시 두 번째 플레이어의 캐릭터가 반환된다',
  apiDoc: 2,
  precondition: ['두 번째 플레이어 계정의 캐릭터 보유'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
    p2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 토큰 = '';
  let 계정번호 = -1;
  let 캐릭터 = -1;

  await test.step('두 번째 플레이어 계정과 캐릭터 조회', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    계정번호 = await 계정번호찾기(admin, params.p2Id ?? '');
    캐릭터 = (await 계정캐릭터찾기(admin, params.p2Id ?? '')).번호;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    await verify('두 번째 플레이어 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
    await verify('두 번째 플레이어 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
  });

  await test.step('POST /api/getplayercharacters 를 두 번째 플레이어 계정 번호로 호출', async () => {
    const 있음 = (await 계정캐릭터목록(request, 토큰, 계정번호)).some((c) => Number(c.id) === 캐릭터);
    await verify('두 번째 플레이어의 캐릭터가 반환된다', 있음, true);
  });
});
