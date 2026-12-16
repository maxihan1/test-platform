import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA경매저장데이터, 경매물품만들기, 경매물품목록, 경매물품지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-067',
  name: 'POST /api/createauctionitem 을 같은 저장 데이터로 다시 호출 시 같은 저장 데이터의 경매 물품 2개가 경매 물품 목록에 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['경매 물품 1개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 첫물품 = -1;
  let 둘째물품 = -1;
  const 저장데이터 = QA경매저장데이터();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('경매 물품 생성', async () => {
      첫물품 = (await 경매물품만들기(request, 토큰, 저장데이터)).번호;
      await verify('경매 물품 번호가 응답에 반환된다', 첫물품 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createauctionitem 을 같은 저장 데이터로 다시 호출', async () => {
      둘째물품 = (await 경매물품만들기(request, 토큰, 저장데이터)).번호;
      await verify('다시 만든 경매 물품 번호가 처음 번호와 다르게 반환된다', 둘째물품 > 0 && 둘째물품 !== 첫물품, true);
      const 같은데이터 = (await 경매물품목록(request, 토큰)).filter((a) => a.saveData === 저장데이터);
      await verify('같은 저장 데이터의 경매 물품 2개가 경매 물품 목록에 반환된다', 같은데이터.length, 2);
    });
  } finally {
    await 경매물품지우기(request, 토큰, 첫물품);
    await 경매물품지우기(request, 토큰, 둘째물품);
  }
});
