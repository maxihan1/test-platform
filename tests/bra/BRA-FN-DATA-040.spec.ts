import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 모든캐릭터목록, 서버토큰받기, 친구목록들, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-040',
  name: 'POST /api/deleteplayercharacter 로 그 캐릭터 삭제 시 캐릭터만 지워진 채 400 응답이 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  held: '보류 — 친구 목록이 없는 캐릭터(API 로 만든 캐릭터는 늘 친구 목록이 같이 생긴다)',
  precondition: ['친구 목록이 없는 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
    캐릭터번호: z.number().int().describe('친구 목록이 없는 캐릭터 번호'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('게임 서버 토큰 발급', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('친구 목록이 없는 캐릭터 조회', async () => {
    const 있음 = (await 모든캐릭터목록(request, 토큰)).some((c) => Number(c.id) === params.캐릭터번호);
    await verify('그 캐릭터가 모든 캐릭터 목록에 반환된다', 있음, true, { blocker: true });
    const 친구 = (await 친구목록들(request, 토큰)).some((f) => Number(f.playerCharacterId) === params.캐릭터번호);
    await verify('그 캐릭터의 친구 목록이 반환되지 않는다', 친구, false, { blocker: true });
  });

  await test.step('POST /api/deleteplayercharacter 로 그 캐릭터 삭제', async () => {
    const 응답 = await 캐릭터지우기(request, 토큰, params.캐릭터번호);
    const 코드 = await verify('캐릭터 삭제 응답 코드가 400 으로 반환된다', 응답?.status(), expected.응답코드);
    const 남음 = (await 모든캐릭터목록(request, 토큰)).some((c) => Number(c.id) === params.캐릭터번호);
    const 지워짐 = await verify('그 캐릭터가 캐릭터 목록에 반환되지 않는다', 남음, false);
    await verify('캐릭터만 지워진 채 400 응답이 반환된다', 코드 && 지워짐, true);
  });
});
