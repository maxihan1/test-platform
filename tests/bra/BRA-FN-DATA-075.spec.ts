import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템행찾기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-075',
  name: 'POST /api/createiteminstance 를 같은 ItemInstanceId 로 다시 호출 시 같은 ItemInstanceId 의 행 2개가 아이템 인스턴스 목록에 반환된다',
  apiDoc: 2,
  precondition: ['아이템 인스턴스 1개'],
  techniques: ['동등 분할'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 아이템번호 = 새아이템번호();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('아이템 인스턴스 1개 생성', async () => {
      const 결과 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호));
      await verify('아이템 인스턴스 1개가 생성된다', 결과.번호 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createiteminstance 를 같은 ItemInstanceId 로 다시 호출', async () => {
      const 결과 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호));
      await verify('다시 만들기 응답 코드가 200 으로 반환된다', 결과.상태, 200);
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      await verify('같은 ItemInstanceId 의 행 2개가 아이템 인스턴스 목록에 반환된다', 행들.length, 2);
    });
  } finally {
    await 아이템인스턴스모두지우기(request, 토큰, 아이템번호);
  }
});
