import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로, 장면 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 상점창 } from './pages/shop.page.js';

const 이백 = defineCase({
  tcId: 'BRMO-FN-GOLD-001',
  name: '로비 화면 상단 바 골드 영역 진입 시 골드가 "200 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 천단위 = defineCase({
  tcId: 'BRMO-FN-GOLD-004',
  name: '로비 화면 골드 1,250 에서 상단 바 골드 영역 진입 시 골드가 "1,250 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 1,250 설정 상태'],
  params: null,
  expected: null,
});

const 상점골드 = defineCase({
  tcId: 'BRMO-FN-GOLD-002',
  name: '[상점] 창 보유 골드 줄 진입 시 "보유 골드 1,250" 으로 단위 없이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 1,250 상태'],
  params: null,
  expected: null,
});

const 가방골드 = defineCase({
  tcId: 'BRMO-FN-GOLD-003',
  name: '[가방] 창 골드 줄 진입 시 "골드 1,250" 으로 단위 없이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 1,250 상태'],
  params: null,
  expected: null,
});

const 구매차감 = defineCase({
  tcId: 'BRMO-FN-GOLD-007',
  name: '[상점] 창 [녹슨 단검] 구매 시 골드가 80 줄어 120 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 길드차감 = defineCase({
  tcId: 'BRMO-FN-GOLD-006',
  name: '[길드] 창에서 길드 만들기 시 골드가 500 줄어 100 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 600 · 길드 없음 상태'],
  params: null,
  expected: null,
});

const 음수없음 = defineCase({
  tcId: 'BRMO-FN-GOLD-005',
  name: '[상점] 창 [체력 물약] 2번 구매 시 골드가 0 으로 표시되고 음수로 변경되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 30 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-058',
  name: '로비에서 골드를 바꿔 가며 상단 바 · 상점 · 가방의 골드 표기를 보고 물건을 사고 길드를 만들어 골드가 쓰이는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [이백, 천단위, 상점골드, 가방골드, 구매차감, 길드차감, 음수없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(이백, async () => {
    await test.step('상단 바 골드 영역 진입', async () => {
      await GM골드(game, 200);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await verify('골드가 "200 G" 로 표시된다', await hud.골드글기다리기('200 G'), '200 G');
    });
  });

  await test.case(천단위, async () => {
    await test.step('골드 1,250 에서 상단 바 골드 영역 진입', async () => {
      await GM골드(game, 1250);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await verify('골드가 "1,250 G" 로 표시된다', await hud.골드글기다리기('1,250 G'), '1,250 G');
    });
  });

  await test.case(상점골드, async () => {
    await test.step('[상점] 창 보유 골드 줄 진입', async () => {
      await verify('상단 바 골드가 "1,250 G" 로 맞춰진 채 표시된다', await hud.골드글(), '1,250 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('"보유 골드 1,250" 으로 단위 없이 표시된다', await 상점.보유골드글기다리기('보유 골드 1,250'), '보유 골드 1,250');
    });
  });

  await test.case(가방골드, async () => {
    await test.step('[가방] 창 골드 줄 진입', async () => {
      await verify('상단 바 골드가 "1,250 G" 로 맞춰진 채 표시된다', await hud.골드글(), '1,250 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 골드줄 = (await 가방.능력줄()).split(' · ').find((g) => g.startsWith('골드')) ?? '';
      await verify('"골드 1,250" 으로 단위 없이 표시된다', 골드줄, '골드 1,250');
    });
  });

  await test.case(구매차감, async () => {
    await test.step('[상점] 창 [녹슨 단검] 구매', async () => {
      await GM골드(game, 200);
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await hud.골드글기다리기('200 G'), '200 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await verify('골드가 80 줄어 120 으로 표시된다', await hud.골드글기다리기('120 G'), '120 G');
    });
  });

  await test.case(길드차감, async () => {
    await test.step('[길드] 창에서 길드 만들기', async () => {
      await GM골드(game, 600);
      await verify('상단 바 골드가 "600 G" 로 맞춰진 채 표시된다', await hud.골드글기다리기('600 G'), '600 G', { blocker: true });
      const 길드 = await 길드창.열기(game);
      await verify('[길드] 창에 길드 이름 입력칸이 표시된다', await 길드.이름칸있나(), true, { blocker: true });
      await 길드.만들기(`QA${String(Date.now()).slice(-6)}`);
      await verify('골드가 500 줄어 100 으로 표시된다', await hud.골드글기다리기('100 G'), '100 G');
    });
  });

  await test.case(음수없음, async () => {
    await test.step('[체력 물약] 2번 구매', async () => {
      await GM골드(game, 30);
      await verify('상단 바 골드가 "30 G" 로 맞춰진 채 표시된다', await hud.골드글기다리기('30 G'), '30 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 상점.구매('체력 물약');
      await hud.골드글기다리기('0 G');
      await 상점.구매('체력 물약');
      await hud.알림기다리기('골드가 부족합니다');
      await verify('골드가 0 으로 표시되고 음수로 변경되지 않는다', await hud.골드글(), '0 G');
    });
  });
});
