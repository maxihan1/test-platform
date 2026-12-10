import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편저장데이터, 서버토큰받기, 우편만들기, 우편조회, 우편지우기, 일회용캐릭터준비, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-090',
  name: 'POST /api/getmailmessage 로 그 우편 조회 시 그 우편이 200 으로 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['다른 일회용 계정 캐릭터에게 보낸 우편 1통'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  let 서버계정번호 = -1;
  let 캐릭터계정번호 = -1;
  let 우편 = -1;
  try {
    await test.step('다른 일회용 계정에 "qa-" 캐릭터 생성', async () => {
      const 서버 = await 서버토큰받기(request, params.serverPassword ?? '');
      토큰 = 서버.토큰;
      서버계정번호 = 서버.계정번호;
      const 준비 = await 일회용캐릭터준비(request, admin, 토큰);
      캐릭터 = 준비.캐릭터;
      캐릭터계정번호 = 준비.계정번호;
    });

    await test.step('그 캐릭터에게 우편 1통 생성', async () => {
      우편 = (await 우편만들기(request, 토큰, 캐릭터, QA우편저장데이터())).번호;
    });

    await test.step('다른 일회용 계정 캐릭터와 보낸 우편 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
      await verify('우편 받는 캐릭터의 계정 번호가 게임 서버 토큰의 계정 번호와 다르다', 캐릭터계정번호 > 0 && 캐릭터계정번호 !== 서버계정번호, true, { blocker: true });
      await verify('보낸 우편 번호가 조회된다', 우편 > 0, true, { blocker: true });
    });

    await test.step('POST /api/getmailmessage 로 그 우편 조회', async () => {
      const 조회 = await 우편조회(request, 토큰, 우편);
      const 코드 = await verify('우편 조회 응답 코드가 200 으로 반환된다', 조회.상태, expected.응답코드);
      const 번호 = await verify('조회한 우편 번호가 보낸 우편 번호로 반환된다', Number(조회.값.id ?? -1), 우편);
      await verify('그 우편이 200 으로 반환된다', 코드 && 번호, true);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
