import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서버토큰받기, 없는번호, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-031',
  name: 'POST /api/createplayercharacter 를 대문자로만 바꾼 같은 이름으로 호출 시 응답 코드가 400 으로 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['"qa-" 소문자 이름 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 첫캐릭터 = -1;
  let 둘째캐릭터 = -1;
  const 이름 = 새아이디();
  try {
    await test.step('게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 소문자 이름 캐릭터 생성', async () => {
      첫캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 이름)).번호;
      await verify('"qa-" 소문자 이름 캐릭터 번호가 응답에 반환된다', 첫캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createplayercharacter 를 대문자로만 바꾼 같은 이름으로 호출', async () => {
      const 결과 = await 캐릭터만들기(request, 토큰, 계정번호, 이름.toUpperCase());
      둘째캐릭터 = 결과.번호;
      await verify('응답 코드가 400 으로 반환된다', 결과.상태, expected.응답코드);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 둘째캐릭터);
    await 캐릭터지우기(request, 토큰, 첫캐릭터);
  }
});
