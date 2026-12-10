import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템행찾기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-078',
  name: 'POST /api/createiteminstance 를 게임에 없는 아이템 이름으로 호출 시 그 아이템 이름의 저장 데이터가 아이템 인스턴스 목록에 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 토큰 발급 상태'],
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

    await test.step('POST /api/createiteminstance 를 게임에 없는 아이템 이름으로 호출', async () => {
      const 결과 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호, { ItemName: 'qa-없는아이템', DisplayName: 'qa-없는아이템' }));
      await verify('아이템 인스턴스 만들기 응답 코드가 200 으로 반환된다', 결과.상태, 200);
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      const 저장 = JSON.parse(행들[0]?.저장데이터 ?? '{}') as Record<string, unknown>;
      await verify('그 아이템 이름의 저장 데이터가 아이템 인스턴스 목록에 반환된다', 저장.ItemName, 'qa-없는아이템');
    });
  } finally {
    await 아이템인스턴스모두지우기(request, 토큰, 아이템번호);
  }
});
