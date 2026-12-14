import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 상점창 } from './pages/shop.page.js';
const 반지가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-025',
  name: '상점 "행운의 반지" 가격 읽기 시 "행운의 반지" 상점가가 "300 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:행운의 반지'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});
const 목걸이가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-026',
  name: '상점 "현자의 목걸이" 가격 읽기 시 "현자의 목걸이" 상점가가 "300 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:현자의 목걸이'],
  params: null,
  expected: null,
});
const 가죽가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-027',
  name: '상점 "가죽 갑옷" 가격 읽기 시 "가죽 갑옷" 상점가가 "100 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:가죽 갑옷'],
  params: null,
  expected: null,
});
const 단검가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-028',
  name: '상점 "녹슨 단검" 가격 읽기 시 "녹슨 단검" 상점가가 "80 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});
const 사슬가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-029',
  name: '상점 "사슬 갑옷" 가격 읽기 시 "사슬 갑옷" 상점가가 "400 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:사슬 갑옷'],
  params: null,
  expected: null,
});
const 물약가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-030',
  name: '상점 "체력 물약" 가격 읽기 시 "체력 물약" 상점가가 "30 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});
const 롱소드가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-031',
  name: '상점 "강철 롱소드" 가격 읽기 시 "강철 롱소드" 상점가가 "350 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:강철 롱소드'],
  params: null,
  expected: null,
});
const 도끼가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-032',
  name: '상점 "룬 새김 도끼" 가격 읽기 시 "룬 새김 도끼" 상점가가 "900 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});
const 조약돌가격 = defineCase({
  tcId: 'BRMO-FN-ITEM-024',
  name: '상점 "조약돌" 가격 읽기 시 "조약돌" 상점가가 "3 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-056',
  name: '아이템 — 로비에서 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [반지가격, 목걸이가격, 가죽가격, 단검가격, 사슬가격, 물약가격, 롱소드가격, 도끼가격, 조약돌가격],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(반지가격, async () => {
    await test.step('상점 "행운의 반지" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"행운의 반지" 상점가가 "300 G" 로 표시된다', await 상점.가격('행운의 반지'), '300 G');
    });
  });

  await test.case(목걸이가격, async () => {
    await test.step('상점 "현자의 목걸이" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"현자의 목걸이" 상점가가 "300 G" 로 표시된다', await 상점.가격('현자의 목걸이'), '300 G');
    });
  });

  await test.case(가죽가격, async () => {
    await test.step('상점 "가죽 갑옷" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"가죽 갑옷" 상점가가 "100 G" 로 표시된다', await 상점.가격('가죽 갑옷'), '100 G');
    });
  });

  await test.case(단검가격, async () => {
    await test.step('상점 "녹슨 단검" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"녹슨 단검" 상점가가 "80 G" 로 표시된다', await 상점.가격('녹슨 단검'), '80 G');
    });
  });

  await test.case(사슬가격, async () => {
    await test.step('상점 "사슬 갑옷" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"사슬 갑옷" 상점가가 "400 G" 로 표시된다', await 상점.가격('사슬 갑옷'), '400 G');
    });
  });

  await test.case(물약가격, async () => {
    await test.step('상점 "체력 물약" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"체력 물약" 상점가가 "30 G" 로 표시된다', await 상점.가격('체력 물약'), '30 G');
    });
  });

  await test.case(롱소드가격, async () => {
    await test.step('상점 "강철 롱소드" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"강철 롱소드" 상점가가 "350 G" 로 표시된다', await 상점.가격('강철 롱소드'), '350 G');
    });
  });

  await test.case(도끼가격, async () => {
    await test.step('상점 "룬 새김 도끼" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"룬 새김 도끼" 상점가가 "900 G" 로 표시된다', await 상점.가격('룬 새김 도끼'), '900 G');
    });
  });


  await test.case(조약돌가격, async () => {
    await test.step('상점 "조약돌" 가격 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"조약돌" 상점가가 "3 G" 로 표시된다', await 상점.가격('조약돌'), '3 G');
    });
  });
});
