import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편저장데이터, 서버토큰받기, 없는번호, 우편만들기, 우편조회, 우편지우기, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-041',
  name: 'POST /api/deleteplayercharacter 로 그 캐릭터 삭제 시 그 우편이 getmailmessage 에 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터 1명에게 보낸 우편 1통'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 캐릭터 = -1;
  let 우편 = -1;
  try {
    await test.step('게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 캐릭터 1명에게 우편 1통 발송', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
      우편 = (await 우편만들기(request, 토큰, 캐릭터, QA우편저장데이터())).번호;
      await verify('우편 번호가 응답에 반환된다', 우편 > 0, true, { blocker: true });
    });

    await test.step('POST /api/deleteplayercharacter 로 그 캐릭터 삭제', async () => {
      const 응답 = await 캐릭터지우기(request, 토큰, 캐릭터);
      await verify('캐릭터 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      캐릭터 = -1;
      const 조회 = await 우편조회(request, 토큰, 우편);
      const 코드 = await verify('우편 조회 응답 코드가 200 으로 반환된다', 조회.상태, expected.응답코드);
      const 번호 = await verify('그 우편 번호가 우편 조회에 반환된다', Number(조회.값.id ?? -1), 우편);
      await verify('그 우편이 getmailmessage 에 200 으로 반환된다', 코드 && 번호, true);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
