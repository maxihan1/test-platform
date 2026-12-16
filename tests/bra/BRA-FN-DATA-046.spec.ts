import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 길드만들기, 길드목록, 길드지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-046',
  name: 'POST /api/createguild 로 GuildName 이 "qa-" 인 길드 생성 시 길드 번호가 든 200 응답이 반환된다',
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
  let 길드 = -1;
  const 저장데이터 = QA길드데이터(새아이디());
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createguild 로 GuildName 이 "qa-" 인 길드 생성', async () => {
      const 결과 = await 길드만들기(request, 토큰, 저장데이터);
      길드 = 결과.번호;
      const 코드 = await verify('길드 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 번호 = await verify('길드 번호가 응답에 반환된다', 길드 > 0, true);
      await verify('길드 번호가 든 200 응답이 반환된다', 코드 && 번호, true);
    });

    await test.step('POST /api/getguilds 로 길드 목록 조회', async () => {
      const 줄 = (await 길드목록(request, 토큰)).find((g) => Number(g.id) === 길드);
      await verify('만든 길드가 보낸 저장 데이터로 길드 목록에 반환된다', String(줄?.saveData ?? '목록에 없음'), 저장데이터);
    });

    await test.step('POST /api/deleteguild 로 그 길드 삭제', async () => {
      const 응답 = await 길드지우기(request, 토큰, 길드);
      await verify('길드 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 남음 = (await 길드목록(request, 토큰)).some((g) => Number(g.id) === 길드);
      await verify('삭제한 길드가 길드 목록에 반환되지 않는다', 남음, false);
      길드 = -1;
    });
  } finally {
    await 길드지우기(request, 토큰, 길드);
  }
});
