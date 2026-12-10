import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA경매저장데이터, 경매물품만들기, 경매물품목록, 경매물품지우기, 서버토큰받기, 저장데이터칸 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-066',
  name: 'POST /api/createauctionitem 을 CurrencyAmount 가 -100 인 저장 데이터로 호출 시 CurrencyAmount 가 -100 인 저장 데이터가 경매 물품 목록에 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 토큰 발급 상태'],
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

    await test.step('POST /api/createauctionitem 을 CurrencyAmount 가 -100 인 저장 데이터로 호출', async () => {
      물품 = (await 경매물품만들기(request, 토큰, QA경매저장데이터(-100))).번호;
      await verify('경매 물품 번호가 응답에 반환된다', 물품 > 0, true);
      const 줄 = (await 경매물품목록(request, 토큰)).find((a) => Number(a.id) === 물품);
      await verify('CurrencyAmount 가 -100 인 저장 데이터가 경매 물품 목록에 반환된다', Number(저장데이터칸(줄?.saveData, 'CurrencyAmount') ?? Number.NaN), -100);
    });
  } finally {
    await 경매물품지우기(request, 토큰, 물품);
  }
});
