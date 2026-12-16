import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서버토큰받기, 없는번호, 친구목록저장 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-057',
  name: 'POST /api/savefriendlist 를 없는 캐릭터 번호로 호출 시 "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['게임 서버 토큰 발급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류본문: z.string().describe('오류 응답 본문').default('Error occured on server.  See server logs for more details.'),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('게임 서버 토큰 발급', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('POST /api/savefriendlist 를 없는 캐릭터 번호로 호출', async () => {
    const 캐릭터 = 없는번호();
    const 응답 = await 친구목록저장(request, 토큰, 캐릭터, JSON.stringify({ PlayerCharacterId: 캐릭터, PlayerIdList: [] }));
    const 코드 = await verify('친구 목록 저장 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('응답 본문이 "Error occured on server.  See server logs for more details." 로 반환된다', await 응답.text(), expected.오류본문);
    await verify('"Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다', 코드 && 본문, true);
  });
});
