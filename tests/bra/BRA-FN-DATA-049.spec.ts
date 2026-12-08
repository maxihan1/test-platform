import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 길드만들기, 길드목록, 길드지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-049',
  name: 'POST /api/getguilds 호출 시 두 길드가 길드 목록에 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 길드 2개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 첫길드 = -1;
  let 둘째길드 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 길드 2개 생성', async () => {
      첫길드 = (await 길드만들기(request, 토큰, QA길드데이터(새아이디()))).번호;
      둘째길드 = (await 길드만들기(request, 토큰, QA길드데이터(새아이디()))).번호;
      const 첫번호 = await verify('첫 "qa-" 길드 번호가 응답에 반환된다', 첫길드 > 0, true, { blocker: true });
      const 둘째번호 = await verify('둘째 "qa-" 길드 번호가 응답에 반환된다', 둘째길드 > 0, true, { blocker: true });
      await verify('"qa-" 길드 2개가 생성된다', 첫번호 && 둘째번호, true, { blocker: true });
    });

    await test.step('POST /api/getguilds 호출', async () => {
      const 번호들 = (await 길드목록(request, 토큰)).map((g) => Number(g.id));
      const 첫 = await verify('첫 길드가 길드 목록에 반환된다', 번호들.includes(첫길드), true);
      const 둘째 = await verify('둘째 길드가 길드 목록에 반환된다', 번호들.includes(둘째길드), true);
      await verify('두 길드가 길드 목록에 반환된다', 첫 && 둘째, true);
    });
  } finally {
    await 길드지우기(request, 토큰, 첫길드);
    await 길드지우기(request, 토큰, 둘째길드);
  }
});
