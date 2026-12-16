import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 길드만들기, 길드멤버번호들, 길드목록, 길드지우기, 서버토큰받기, 없는번호, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-043',
  name: 'POST /api/deleteplayercharacter 로 그 캐릭터 삭제 시 길드 저장 데이터의 MemberList 에 그 캐릭터 번호가 반환된다',
  apiDoc: 2,
  precondition: ['길드 MemberList 에 든 "qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 캐릭터 = -1;
  let 길드 = -1;
  try {
    await test.step('게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('길드 MemberList 에 "qa-" 캐릭터 추가', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
      길드 = (await 길드만들기(request, 토큰, QA길드데이터(새아이디(), [캐릭터]))).번호;
      await verify('길드 번호가 응답에 반환된다', 길드 > 0, true, { blocker: true });
    });

    await test.step('POST /api/deleteplayercharacter 로 그 캐릭터 삭제', async () => {
      const 응답 = await 캐릭터지우기(request, 토큰, 캐릭터);
      await verify('캐릭터 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 번호 = 캐릭터;
      캐릭터 = -1;
      const 줄 = (await 길드목록(request, 토큰)).find((g) => Number(g.id) === 길드);
      await verify('길드 저장 데이터의 MemberList 에 그 캐릭터 번호가 반환된다', 길드멤버번호들(줄?.saveData).includes(번호), true);
    });
  } finally {
    await 길드지우기(request, 토큰, 길드);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
