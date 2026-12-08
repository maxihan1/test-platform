import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, QA캐릭터데이터, 새아이템번호, 서버토큰받기, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템행찾기, 없는번호, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-042',
  name: 'POST /api/deleteplayercharacter 로 그 캐릭터 삭제 시 그 아이템 인스턴스가 getiteminstances 에 반환된다',
  apiDoc: 2,
  precondition: ['가방에 아이템 인스턴스 1개가 든 "qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 캐릭터 = -1;
  let 아이템번호 = '';
  try {
    await test.step('게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('아이템 인스턴스 1개가 든 "qa-" 캐릭터 생성', async () => {
      아이템번호 = 새아이템번호();
      const 아이템 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호));
      await verify('아이템 인스턴스 행 번호가 응답에 반환된다', 아이템.번호 > 0, true, { blocker: true });
      const 이름 = 새아이디();
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 이름, QA캐릭터데이터(이름, [아이템번호]))).번호;
      await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/deleteplayercharacter 로 그 캐릭터 삭제', async () => {
      const 응답 = await 캐릭터지우기(request, 토큰, 캐릭터);
      await verify('캐릭터 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      캐릭터 = -1;
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      await verify('그 아이템 인스턴스가 getiteminstances 에 반환된다', 행들.length, 1);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
    await 아이템인스턴스모두지우기(request, 토큰, 아이템번호);
  }
});
