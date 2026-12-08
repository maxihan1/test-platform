import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 길드만들기, 길드목록, 길드지우기, 서버토큰받기, 저장데이터칸 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-050',
  name: 'POST /api/createguild 를 같은 GuildName 으로 호출 시 같은 GuildName 의 길드 2개가 길드 목록에 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['GuildName 이 "qa-" 인 길드 1개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 첫길드 = -1;
  let 둘째길드 = -1;
  const 이름 = 새아이디();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('GuildName 이 "qa-" 인 길드 생성', async () => {
      첫길드 = (await 길드만들기(request, 토큰, QA길드데이터(이름))).번호;
      await verify('GuildName 이 "qa-" 인 길드 번호가 응답에 반환된다', 첫길드 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createguild 를 같은 GuildName 으로 호출', async () => {
      둘째길드 = (await 길드만들기(request, 토큰, QA길드데이터(이름))).번호;
      const 같은이름 = (await 길드목록(request, 토큰)).filter((g) => 저장데이터칸(g.saveData, 'GuildName') === 이름);
      await verify('같은 GuildName 의 길드 2개가 길드 목록에 반환된다', 같은이름.length, 2);
    });
  } finally {
    await 길드지우기(request, 토큰, 첫길드);
    await 길드지우기(request, 토큰, 둘째길드);
  }
});
