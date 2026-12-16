import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA아이템저장데이터, 서버토큰받기, 새아이템번호, 아이템인스턴스만들기, 아이템인스턴스모두지우기, 아이템인스턴스지우기, 아이템행찾기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-068',
  name: 'POST /api/createiteminstance 로 아이템 인스턴스 생성 시 행 번호가 든 200 응답이 반환된다',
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
  let 아이템번호 = '';
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createiteminstance 로 아이템 인스턴스 생성', async () => {
      아이템번호 = 새아이템번호();
      const 결과 = await 아이템인스턴스만들기(request, 토큰, 아이템번호, QA아이템저장데이터(아이템번호));
      const 코드 = await verify('아이템 인스턴스 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 번호 = await verify('행 번호가 응답에 반환된다', 결과.번호 > 0, true);
      await verify('행 번호가 든 200 응답이 반환된다', 코드 && 번호, true);
    });

    await test.step('POST /api/getiteminstances 로 아이템 인스턴스 목록 조회', async () => {
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      await verify('만든 아이템 인스턴스가 목록에 1행 반환된다', 행들.length, 1);
    });

    await test.step('POST /api/deleteiteminstance 로 그 아이템 인스턴스 삭제', async () => {
      const 응답 = await 아이템인스턴스지우기(request, 토큰, 아이템번호);
      await verify('아이템 인스턴스 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 행들 = await 아이템행찾기(request, 토큰, 아이템번호);
      await verify('삭제한 아이템 인스턴스가 목록에 반환되지 않는다', 행들.length, 0);
    });
  } finally {
    await 아이템인스턴스모두지우기(request, 토큰, 아이템번호);
  }
});
