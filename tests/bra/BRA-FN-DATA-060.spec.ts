import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA경매저장데이터, 경매물품만들기, 경매물품목록, 경매물품지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-060',
  name: 'POST /api/createauctionitem 으로 경매 물품 생성 시 경매 물품 번호가 든 200 응답이 반환된다',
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
  let 물품 = -1;
  const 저장데이터 = QA경매저장데이터();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/createauctionitem 으로 경매 물품 생성', async () => {
      const 결과 = await 경매물품만들기(request, 토큰, 저장데이터);
      물품 = 결과.번호;
      const 코드 = await verify('경매 물품 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 번호 = await verify('경매 물품 번호가 응답에 반환된다', 물품 > 0, true);
      await verify('경매 물품 번호가 든 200 응답이 반환된다', 코드 && 번호, true);
    });

    await test.step('POST /api/getauctionitems 로 경매 물품 목록 조회', async () => {
      const 줄 = (await 경매물품목록(request, 토큰)).find((a) => Number(a.id) === 물품);
      await verify('만든 경매 물품이 보낸 저장 데이터로 경매 물품 목록에 반환된다', String(줄?.saveData ?? '목록에 없음'), 저장데이터);
    });

    await test.step('POST /api/deleteauctionitem 으로 그 경매 물품 삭제', async () => {
      const 응답 = await 경매물품지우기(request, 토큰, 물품);
      await verify('경매 물품 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 남음 = (await 경매물품목록(request, 토큰)).some((a) => Number(a.id) === 물품);
      await verify('삭제한 경매 물품이 경매 물품 목록에 반환되지 않는다', 남음, false);
      물품 = -1;
    });
  } finally {
    await 경매물품지우기(request, 토큰, 물품);
  }
});
