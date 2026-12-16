import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA캐릭터데이터, 계정캐릭터목록, 서버토큰받기, 캐릭터만들기, 캐릭터저장, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디, 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-026',
  name: 'POST /api/saveplayercharacter 로 이름과 저장 데이터 변경 시 변경한 이름과 저장 데이터가 캐릭터 목록에 반환된다',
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
    });

    await test.step('POST /api/saveplayercharacter 로 이름과 저장 데이터 변경', async () => {
      const 새이름 = 새아이디();
      const 새저장데이터 = QA캐릭터데이터(새이름);
      const 응답 = await 캐릭터저장(request, 토큰, 캐릭터, 새이름, 새저장데이터);
      await verify('캐릭터 저장 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 줄 = (await 계정캐릭터목록(request, 토큰, 계정번호)).find((c) => Number(c.id) === 캐릭터);
      const 이름 = await verify('캐릭터 목록의 그 캐릭터 이름이 변경한 이름으로 표시된다', String(줄?.name ?? ''), 새이름);
      const 저장 = await verify('캐릭터 목록의 그 캐릭터 저장 데이터가 변경한 값으로 표시된다', String(줄?.saveData ?? ''), 새저장데이터);
      await verify('변경한 이름과 저장 데이터가 캐릭터 목록에 반환된다', 이름 && 저장, true);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
