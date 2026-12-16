import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 길드만들기, 길드목록, 길드지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-048',
  name: 'POST /api/deleteguild 로 그 길드 삭제 시 그 길드가 길드 목록에 반환되지 않는다',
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
      const 있음 = (await 길드목록(request, 토큰)).some((g) => Number(g.id) === 길드);
      await verify('"qa-" 길드가 길드 목록에 조회된다', 길드 > 0 && 있음, true, { blocker: true });
    });

    await test.step('POST /api/deleteguild 로 그 길드 삭제', async () => {
      const 응답 = await 길드지우기(request, 토큰, 길드);
      await verify('길드 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 남음 = (await 길드목록(request, 토큰)).some((g) => Number(g.id) === 길드);
      await verify('그 길드가 길드 목록에 반환되지 않는다', 남음, false);
      길드 = -1;
    });
  } finally {
    await 길드지우기(request, 토큰, 길드);
  }
});
