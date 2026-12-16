import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 데이터호출, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-101',
  name: 'POST /api/createiteminstance 를 글자 ItemInstanceId 로 호출 시 응답 코드가 400 으로 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 토큰 발급 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';

  await test.step('게임 서버 토큰 발급', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('POST /api/createiteminstance 를 글자 ItemInstanceId 로 호출', async () => {
    const 응답 = await 데이터호출(request, 토큰, '/api/createiteminstance', '{"ItemInstanceId":"abc","SaveData":"x"}');
    await verify('응답 코드가 400 으로 반환된다', 응답.status(), 400);
  });
});
