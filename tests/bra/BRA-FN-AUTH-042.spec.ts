import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-042',
  name: 'GET /opsapi/summary 를 게임 서버 토큰으로 호출 시 본문 없는 401 응답이 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['게임 서버 토큰 발급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('게임 서버 토큰 발급', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('GET /opsapi/summary 를 게임 서버 토큰으로 호출', async () => {
    const 응답 = await request.get('/opsapi/summary', { headers: 인증머리(토큰) });
    const 코드 = await verify('대시보드 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('대시보드 응답 본문이 빈 글로 반환된다', await 응답.text(), '');
    await verify('본문 없는 401 응답이 반환된다', 코드 && 본문, true);
  });
});
