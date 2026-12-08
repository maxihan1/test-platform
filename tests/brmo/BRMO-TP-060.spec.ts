import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇모두끄기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 상점창 } from './pages/shop.page.js';

const 조약돌 = defineCase({
  tcId: 'BRMO-FN-ITEM-032',
  name: '[상점] 창 [조약돌] 줄 가격 영역 진입 시 조약돌 상점가가 "3 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 반지 = defineCase({
  tcId: 'BRMO-FN-ITEM-033',
  name: '[상점] 창 [행운의 반지] 줄 가격 영역 진입 시 행운의 반지 상점가가 "300 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 목걸이 = defineCase({
  tcId: 'BRMO-FN-ITEM-034',
  name: '[상점] 창 [현자의 목걸이] 줄 가격 영역 진입 시 현자의 목걸이 상점가가 "300 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 가죽갑옷 = defineCase({
  tcId: 'BRMO-FN-ITEM-035',
  name: '[상점] 창 [가죽 갑옷] 줄 가격 영역 진입 시 가죽 갑옷 상점가가 "100 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 단검 = defineCase({
  tcId: 'BRMO-FN-ITEM-036',
  name: '[상점] 창 [녹슨 단검] 줄 가격 영역 진입 시 녹슨 단검 상점가가 "80 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 사슬갑옷 = defineCase({
  tcId: 'BRMO-FN-ITEM-037',
  name: '[상점] 창 [사슬 갑옷] 줄 가격 영역 진입 시 사슬 갑옷 상점가가 "400 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 물약 = defineCase({
  tcId: 'BRMO-FN-ITEM-038',
  name: '[상점] 창 [체력 물약] 줄 가격 영역 진입 시 체력 물약 상점가가 "30 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 롱소드 = defineCase({
  tcId: 'BRMO-FN-ITEM-039',
  name: '[상점] 창 [강철 롱소드] 줄 가격 영역 진입 시 강철 롱소드 상점가가 "350 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 도끼 = defineCase({
  tcId: 'BRMO-FN-ITEM-040',
  name: '[상점] 창 [룬 새김 도끼] 줄 가격 영역 진입 시 룬 새김 도끼 상점가가 "900 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-060',
  name: '로비에서 상점 창을 열어 상품마다 가격 표기를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [조약돌, 반지, 목걸이, 가죽갑옷, 단검, 사슬갑옷, 물약, 롱소드, 도끼],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('치울 것 없음 — 켜 둔 봇만 끈다', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(조약돌, async () => {
    await test.step('[조약돌] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('조약돌 상점가가 "3 G" 로 표시된다', (await 상점.상품('조약돌')).가격, '3 G');
    });
  });

  await test.case(반지, async () => {
    await test.step('[행운의 반지] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('행운의 반지 상점가가 "300 G" 로 표시된다', (await 상점.상품('행운의 반지')).가격, '300 G');
    });
  });

  await test.case(목걸이, async () => {
    await test.step('[현자의 목걸이] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('현자의 목걸이 상점가가 "300 G" 로 표시된다', (await 상점.상품('현자의 목걸이')).가격, '300 G');
    });
  });

  await test.case(가죽갑옷, async () => {
    await test.step('[가죽 갑옷] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('가죽 갑옷 상점가가 "100 G" 로 표시된다', (await 상점.상품('가죽 갑옷')).가격, '100 G');
    });
  });

  await test.case(단검, async () => {
    await test.step('[녹슨 단검] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('녹슨 단검 상점가가 "80 G" 로 표시된다', (await 상점.상품('녹슨 단검')).가격, '80 G');
    });
  });

  await test.case(사슬갑옷, async () => {
    await test.step('[사슬 갑옷] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('사슬 갑옷 상점가가 "400 G" 로 표시된다', (await 상점.상품('사슬 갑옷')).가격, '400 G');
    });
  });

  await test.case(물약, async () => {
    await test.step('[체력 물약] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('체력 물약 상점가가 "30 G" 로 표시된다', (await 상점.상품('체력 물약')).가격, '30 G');
    });
  });

  await test.case(롱소드, async () => {
    await test.step('[강철 롱소드] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('강철 롱소드 상점가가 "350 G" 로 표시된다', (await 상점.상품('강철 롱소드')).가격, '350 G');
    });
  });

  await test.case(도끼, async () => {
    await test.step('[룬 새김 도끼] 줄 가격 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('룬 새김 도끼 상점가가 "900 G" 로 표시된다', (await 상점.상품('룬 새김 도끼')).가격, '900 G');
    });
  });
});
