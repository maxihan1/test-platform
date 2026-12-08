import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA캐릭터준비, 서버토큰받기, 우편만들기, 우편조회, 우편지우기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-096',
  name: 'POST /api/createmailmessage 를 JSON 이 아닌 글 SaveData 로 호출 시 보낸 글 그대로 우편 조회에 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  let 우편 = -1;
  const 보낸글 = `qa 저장 데이터 ${새아이디()}`;
  try {
    await test.step('"qa-" 캐릭터 생성', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      캐릭터 = (await QA캐릭터준비(request, 토큰)).캐릭터;
    });

    await test.step('게임 서버 토큰과 "qa-" 캐릭터 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createmailmessage 를 JSON 이 아닌 글 SaveData 로 호출', async () => {
      const 결과 = await 우편만들기(request, 토큰, 캐릭터, 보낸글);
      우편 = 결과.번호;
      await verify('우편 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 조회 = await 우편조회(request, 토큰, 우편);
      await verify('보낸 글 그대로 우편 조회에 반환된다', String(조회.값.saveData ?? ''), 보낸글);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
