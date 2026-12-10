import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템목록글, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템행뽑기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-071',
  name: 'POST /api/getiteminstances 호출 시 두 아이템 인스턴스가 아이템 인스턴스 목록에 반환된다',
  apiDoc: 2,
  precondition: ['아이템 인스턴스 2개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 첫번호 = 새아이템번호();
  const 둘째번호 = 새아이템번호();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('아이템 인스턴스 2개 생성', async () => {
      const 첫결과 = await 아이템인스턴스만들기(request, 토큰, 첫번호, QA아이템저장데이터(첫번호));
      const 둘째결과 = await 아이템인스턴스만들기(request, 토큰, 둘째번호, QA아이템저장데이터(둘째번호));
      await verify('첫째 아이템 인스턴스가 생성된다', 첫결과.번호 > 0, true, { blocker: true });
      await verify('둘째 아이템 인스턴스가 생성된다', 둘째결과.번호 > 0, true, { blocker: true });
    });

    await test.step('POST /api/getiteminstances 호출', async () => {
      const 목록 = await 아이템목록글(request, 토큰);
      await verify('목록 응답 코드가 200 으로 반환된다', 목록.상태, 200);
      const 첫째 = await verify('첫째 아이템 인스턴스가 목록에 1행 반환된다', 아이템행뽑기(목록.글, 첫번호).length, 1);
      const 둘째 = await verify('둘째 아이템 인스턴스가 목록에 1행 반환된다', 아이템행뽑기(목록.글, 둘째번호).length, 1);
      await verify('두 아이템 인스턴스가 아이템 인스턴스 목록에 반환된다', 첫째 && 둘째, true);
    });
  } finally {
    await 아이템인스턴스모두지우기(request, 토큰, 첫번호);
    await 아이템인스턴스모두지우기(request, 토큰, 둘째번호);
  }
});
