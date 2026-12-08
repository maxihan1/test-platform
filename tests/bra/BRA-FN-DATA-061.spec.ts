import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA경매저장데이터, 경매물품만들기, 경매물품목록, 경매물품저장, 경매물품지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-061',
  name: 'POST /api/saveauctionitem 으로 저장 데이터 변경 시 변경한 저장 데이터가 경매 물품 목록에 반환된다',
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
      await verify('경매 물품 번호가 응답에 반환된다', 물품 > 0, true, { blocker: true });
    });

    await test.step('POST /api/saveauctionitem 으로 저장 데이터 변경', async () => {
      const 바꾼데이터 = QA경매저장데이터(200);
      const 응답 = await 경매물품저장(request, 토큰, 물품, 바꾼데이터);
      await verify('경매 물품 저장 응답 코드가 200 으로 반환된다', 응답.status(), 200);
      const 줄 = (await 경매물품목록(request, 토큰)).find((a) => Number(a.id) === 물품);
      await verify('변경한 저장 데이터가 경매 물품 목록에 반환된다', String(줄?.saveData ?? '목록에 없음'), 바꾼데이터);
    });
  } finally {
    await 경매물품지우기(request, 토큰, 물품);
  }
});
