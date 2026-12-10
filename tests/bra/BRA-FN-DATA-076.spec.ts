import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템인스턴스저장 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-076',
  name: 'POST /api/saveiteminstance 를 없는 ItemInstanceId 로 호출 시 "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다',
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

  await test.step('POST /api/saveiteminstance 를 없는 ItemInstanceId 로 호출', async () => {
    const 없는번호 = 새아이템번호();
    const 응답 = await 아이템인스턴스저장(request, 토큰, 없는번호, QA아이템저장데이터(없는번호));
    const 코드 = await verify('저장 응답 코드가 400 으로 반환된다', 응답.status(), 400);
    const 본문 = await verify('응답 본문이 "Error occured on server.  See server logs for more details." 로 반환된다', await 응답.text(), 'Error occured on server.  See server logs for more details.');
    await verify('"Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다', 코드 && 본문, true);
  });
});
