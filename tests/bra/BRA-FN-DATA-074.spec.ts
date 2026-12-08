import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템인스턴스지우기, 아이템행찾기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-074',
  name: 'POST /api/deleteiteminstance 로 그 ItemInstanceId 삭제 시 둘째 행만 아이템 인스턴스 목록에 반환된다',
  apiDoc: 2,
  precondition: ['같은 ItemInstanceId 의 행 2개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 둘째행번호 = -1;
  const 아이템번호 = 새아이템번호();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('같은 ItemInstanceId 로 아이템 인스턴스 2번 생성', async () => {
      const 첫결과 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호));
      const 둘째결과 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호));
      둘째행번호 = 둘째결과.번호;
      await verify('첫 행이 생성된다', 첫결과.번호 > 0, true, { blocker: true });
      await verify('둘째 행이 생성된다', 둘째행번호 > 첫결과.번호, true, { blocker: true });
    });

    await test.step('POST /api/deleteiteminstance 로 그 ItemInstanceId 삭제', async () => {
      const 응답 = await 아이템인스턴스지우기(request, 토큰, 아이템번호);
      await verify('삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      await verify('둘째 행만 아이템 인스턴스 목록에 반환된다', 행들.map((행) => 행.행번호).join(', '), String(둘째행번호));
    });
  } finally {
    await 아이템인스턴스모두지우기(request, 토큰, 아이템번호);
  }
});
