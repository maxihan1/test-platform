import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편저장데이터, 서버토큰받기, 없는번호, 우편만들기, 우편조회, 우편지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-089',
  name: 'POST /api/createmailmessage 를 없는 캐릭터 번호로 호출 시 만든 우편이 우편 조회에 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 토큰 발급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  let 우편 = -1;
  const 저장데이터 = QA우편저장데이터();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createmailmessage 를 없는 캐릭터 번호로 호출', async () => {
      const 결과 = await 우편만들기(request, 토큰, 없는번호(), 저장데이터);
      우편 = 결과.번호;
      await verify('우편 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 조회 = await 우편조회(request, 토큰, 우편);
      const 코드 = await verify('우편 조회 응답 코드가 200 으로 반환된다', 조회.상태, 200);
      const 같음 = await verify('보낸 저장 데이터가 우편 조회에 반환된다', String(조회.값.saveData ?? ''), 저장데이터);
      await verify('만든 우편이 우편 조회에 반환된다', 코드 && 같음, true);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
  }
});
