import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA경매저장데이터, 경매물품만들기, 경매물품목록, 경매물품지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-062',
  name: 'POST /api/deleteauctionitem 으로 그 경매 물품 삭제 시 그 경매 물품이 경매 물품 목록에 반환되지 않는다',
  apiDoc: 2,
  precondition: ['경매 물품 1개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 물품 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('경매 물품 생성', async () => {
      물품 = (await 경매물품만들기(request, 토큰, QA경매저장데이터())).번호;
      const 있음 = (await 경매물품목록(request, 토큰)).some((a) => Number(a.id) === 물품);
      await verify('경매 물품이 경매 물품 목록에 조회된다', 물품 > 0 && 있음, true, { blocker: true });
    });

    await test.step('POST /api/deleteauctionitem 으로 그 경매 물품 삭제', async () => {
      const 응답 = await 경매물품지우기(request, 토큰, 물품);
      await verify('경매 물품 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 남음 = (await 경매물품목록(request, 토큰)).some((a) => Number(a.id) === 물품);
      await verify('그 경매 물품이 경매 물품 목록에 반환되지 않는다', 남음, false);
      물품 = -1;
    });
  } finally {
    await 경매물품지우기(request, 토큰, 물품);
  }
});
