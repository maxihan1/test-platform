import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템인스턴스저장, 아이템행찾기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-069',
  name: 'POST /api/saveiteminstance 로 저장 데이터 변경 시 변경한 저장 데이터가 아이템 인스턴스 목록에 반환된다',
  apiDoc: 2,
  precondition: ['아이템 인스턴스 1개'],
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

    await test.step('POST /api/saveiteminstance 로 저장 데이터 변경', async () => {
      const 새데이터 = QA아이템저장데이터(아이템번호, { ItemQuality: 'Rare' });
      const 응답 = await 아이템인스턴스저장(request, 토큰, 아이템번호, 새데이터);
      await verify('저장 응답 코드가 200 으로 반환된다', 응답.status(), 200);
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      await verify('변경한 저장 데이터가 아이템 인스턴스 목록에 반환된다', 행들[0]?.저장데이터, 새데이터);
    });
  } finally {
    await 아이템인스턴스모두지우기(request, 토큰, 아이템번호);
  }
});
