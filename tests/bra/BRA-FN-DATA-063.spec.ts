import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA경매저장데이터, 경매물품만들기, 경매물품목록, 경매물품지우기, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-063',
  name: 'POST /api/getauctionitems 호출 시 두 경매 물품이 경매 물품 목록에 반환된다',
  apiDoc: 2,
  precondition: ['경매 물품 2개'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 첫물품 = -1;
  let 둘째물품 = -1;
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('경매 물품 2개 생성', async () => {
      첫물품 = (await 경매물품만들기(request, 토큰, QA경매저장데이터())).번호;
      둘째물품 = (await 경매물품만들기(request, 토큰, QA경매저장데이터())).번호;
      const 첫 = await verify('첫 경매 물품 번호가 응답에 반환된다', 첫물품 > 0, true, { blocker: true });
      const 둘째 = await verify('둘째 경매 물품 번호가 응답에 반환된다', 둘째물품 > 0, true, { blocker: true });
      await verify('경매 물품 2개가 생성된다', 첫 && 둘째, true, { blocker: true });
    });

    await test.step('POST /api/getauctionitems 호출', async () => {
      const 번호들 = (await 경매물품목록(request, 토큰)).map((a) => Number(a.id));
      const 첫 = await verify('첫 경매 물품이 경매 물품 목록에 반환된다', 번호들.includes(첫물품), true);
      const 둘째 = await verify('둘째 경매 물품이 경매 물품 목록에 반환된다', 번호들.includes(둘째물품), true);
      await verify('두 경매 물품이 경매 물품 목록에 반환된다', 첫 && 둘째, true);
    });
  } finally {
    await 경매물품지우기(request, 토큰, 첫물품);
    await 경매물품지우기(request, 토큰, 둘째물품);
  }
});
