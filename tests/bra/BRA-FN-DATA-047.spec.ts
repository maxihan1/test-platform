import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 길드만들기, 길드목록, 길드저장, 길드지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-047',
  name: 'POST /api/saveguild 로 저장 데이터 변경 시 변경한 저장 데이터가 길드 목록에 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 길드 1개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 길드 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 길드 생성', async () => {
      길드 = (await 길드만들기(request, 토큰, QA길드데이터(새아이디()))).번호;
      await verify('"qa-" 길드 번호가 응답에 반환된다', 길드 > 0, true, { blocker: true });
    });

    await test.step('POST /api/saveguild 로 저장 데이터 변경', async () => {
      const 바꾼데이터 = QA길드데이터(새아이디());
      const 응답 = await 길드저장(request, 토큰, 길드, 바꾼데이터);
      await verify('길드 저장 응답 코드가 200 으로 반환된다', 응답.status(), 200);
      const 줄 = (await 길드목록(request, 토큰)).find((g) => Number(g.id) === 길드);
      await verify('변경한 저장 데이터가 길드 목록에 반환된다', String(줄?.saveData ?? '목록에 없음'), 바꾼데이터);
    });
  } finally {
    await 길드지우기(request, 토큰, 길드);
  }
});
