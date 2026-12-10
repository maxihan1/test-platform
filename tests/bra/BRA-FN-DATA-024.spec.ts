import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정캐릭터목록, 서버토큰받기, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디, 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-024',
  name: 'POST /api/createplayercharacter 로 그 계정에 "qa-" 이름 캐릭터 생성 시 캐릭터 번호가 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태'],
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
  const 이름 = 새아이디();
  try {
    await test.step('일회용 계정 가입', async () => {
      계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
    });

    await test.step('일회용 계정 번호와 게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('일회용 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createplayercharacter 로 그 계정에 "qa-" 이름 캐릭터 생성', async () => {
      const 결과 = await 캐릭터만들기(request, 토큰, 계정번호, 이름);
      캐릭터 = 결과.번호;
      const 코드 = await verify('캐릭터 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 번호 = await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true);
      await verify('캐릭터 번호가 든 200 응답이 반환된다', 코드 && 번호, true);
    });

    await test.step('POST /api/getplayercharacters 로 그 계정의 캐릭터 목록 조회', async () => {
      const 줄 = (await 계정캐릭터목록(request, 토큰, 계정번호)).find((c) => Number(c.id) === 캐릭터);
      await verify('만든 캐릭터가 보낸 이름으로 캐릭터 목록에 반환된다', String(줄?.name ?? ''), 이름);
    });

    await test.step('POST /api/deleteplayercharacter 로 그 캐릭터 삭제', async () => {
      const 응답 = await 캐릭터지우기(request, 토큰, 캐릭터);
      await verify('캐릭터 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 남음 = (await 계정캐릭터목록(request, 토큰, 계정번호)).some((c) => Number(c.id) === 캐릭터);
      await verify('삭제한 캐릭터가 캐릭터 목록에 반환되지 않는다', 남음, false);
      캐릭터 = -1;
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
