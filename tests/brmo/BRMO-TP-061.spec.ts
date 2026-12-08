import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 안내창부품 } from './components/popup.component.js';
import { GM골드, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 확인창없음 = defineCase({
  tcId: 'BRMO-FN-SHOP-004',
  name: '[상점] 창 [녹슨 단검] [구매] 버튼 선택 시 구매 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 · 상점 창 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 하나늘기 = defineCase({
  tcId: 'BRMO-FN-SHOP-003',
  smoke: true,
  name: '[상점] 창 [녹슨 단검] [구매] 한 번 선택 시 가방에 녹슨 단검이 1개 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 조약돌줄 = defineCase({
  tcId: 'BRMO-FN-SHOP-009',
  name: '[상점] 창 [조약돌] [구매] 선택 후 가방 진입 시 가방에 [조약돌] 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 구매알림 = defineCase({
  tcId: 'BRMO-FN-SHOP-010',
  name: '[상점] 창 [녹슨 단검] 구매 후 알림 대기 시 "녹슨 단검 1개 구매" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 골드차감 = defineCase({
  tcId: 'BRMO-FN-SHOP-006',
  name: '[상점] 창 [녹슨 단검] 구매 후 골드 영역 진입 시 골드가 80 줄어 120 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 딱맞는골드 = defineCase({
  tcId: 'BRMO-FN-SHOP-008',
  name: '[상점] 창 골드 80 에서 [녹슨 단검] [구매] 선택 후 골드 대기 시 녹슨 단검을 사고 골드가 0 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 80 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 하나모자란골드 = defineCase({
  tcId: 'BRMO-FN-SHOP-007',
  name: '[상점] 창 골드 79 에서 [녹슨 단검] 구매 시도 시 녹슨 단검을 사지 못하고 골드가 79 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 79 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 부족알림 = defineCase({
  tcId: 'BRMO-FN-SHOP-011',
  name: '[상점] 창 [룬 새김 도끼] [구매] 선택 시 "골드가 부족합니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 100 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 부족그대로 = defineCase({
  tcId: 'BRMO-FN-SHOP-012',
  name: '[상점] 창 골드 100 에서 [룬 새김 도끼] 구매 시도 후 가방 진입 시 골드 100 과 가방이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 100 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 구매버튼켜짐 = defineCase({
  tcId: 'BRMO-FN-SHOP-020',
  name: '[상점] 창 [룬 새김 도끼] [구매] 버튼 영역 진입 시 [구매] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 0 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-061',
  name: '로비 상점에서 녹슨 단검을 사며 확인 창 · 알림 · 골드 · 가방을 보고 골드가 모자란 구매를 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [확인창없음, 하나늘기, 조약돌줄, 구매알림, 골드차감, 딱맞는골드, 하나모자란골드, 부족알림, 부족그대로, 구매버튼켜짐],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);
  const 골드맞추기 = async (골드: number): Promise<string> => {
    await GM골드(game, 골드);
    return hud.골드글기다리기(`${String(골드)} G`);
  };

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(확인창없음, async () => {
    await test.step('[녹슨 단검] [구매] 버튼 선택', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      const 바로 = await verify('[구매] 한 번 선택만으로 골드가 120 으로 줄어든다', await hud.골드글기다리기('120 G'), '120 G');
      const 창없음 = await verify('구매 뒤 확인 창이 떠 있지 않다', await new 안내창부품(game).떴나(), false);
      await verify('구매 확인 창이 노출되지 않는다', 바로 && 창없음, true);
    });
  });

  await test.case(하나늘기, async () => {
    await test.step('[녹슨 단검] [구매] 한 번 선택', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('녹슨 단검');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await hud.골드글기다리기('120 G');
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 1개 늘어난다', await 가방.개수기다리기('녹슨 단검', 앞 + 1), 앞 + 1);
    });
  });

  await test.case(조약돌줄, async () => {
    await test.step('[조약돌] [구매] 선택 후 가방 진입', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('조약돌');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      const 가방 = await 가방창.열기(game);
      await 가방.개수기다리기('조약돌', 앞 + 1);
      await verify('가방에 [조약돌] 줄이 표시된다', (await 가방.이름줄들('조약돌')).length, 1);
    });
  });

  await test.case(구매알림, async () => {
    await test.step('[녹슨 단검] 구매 후 알림 대기', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await verify('"녹슨 단검 1개 구매" 알림이 노출된다', (await hud.알림기다리기('녹슨 단검 1개 구매')) !== null, true);
    });
  });

  await test.case(골드차감, async () => {
    await test.step('[녹슨 단검] 구매 후 골드 영역 진입', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await verify('골드가 80 줄어 120 으로 표시된다', await hud.골드글기다리기('120 G'), '120 G');
    });
  });

  await test.case(딱맞는골드, async () => {
    await test.step('[녹슨 단검] [구매] 선택 후 골드 대기', async () => {
      await verify('상단 바 골드가 "80 G" 로 맞춰진 채 표시된다', await 골드맞추기(80), '80 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('녹슨 단검');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      const 골드 = await verify('골드가 0 으로 표시된다', await hud.골드글기다리기('0 G'), '0 G');
      const 가방 = await 가방창.열기(game);
      const 샀다 = await verify('가방에 녹슨 단검이 1개 늘어 표시된다', await 가방.개수기다리기('녹슨 단검', 앞 + 1), 앞 + 1);
      await verify('녹슨 단검을 사고 골드가 0 으로 표시된다', 골드 && 샀다, true);
    });
  });

  await test.case(하나모자란골드, async () => {
    await test.step('골드 79 에서 [녹슨 단검] 구매 시도', async () => {
      await verify('상단 바 골드가 "79 G" 로 맞춰진 채 표시된다', await 골드맞추기(79), '79 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('녹슨 단검');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await hud.알림기다리기('골드가 부족합니다');
      const 골드 = await verify('골드가 79 그대로 표시된다', await hud.골드글(), '79 G');
      const 가방 = await 가방창.열기(game);
      const 못삼 = await verify('가방의 녹슨 단검 수가 그대로 표시된다', await 가방.개수('녹슨 단검'), 앞);
      await verify('녹슨 단검을 사지 못하고 골드가 79 그대로 표시된다', 골드 && 못삼, true);
    });
  });

  await test.case(부족알림, async () => {
    await test.step('[룬 새김 도끼] [구매] 선택', async () => {
      await verify('상단 바 골드가 "100 G" 로 맞춰진 채 표시된다', await 골드맞추기(100), '100 G', { blocker: true });
      await hud.알림모으기(4_000);
      const 상점 = await 상점창.열기(game);
      await 상점.구매('룬 새김 도끼');
      await verify('"골드가 부족합니다" 오류 알림이 노출된다', (await hud.알림기다리기('골드가 부족합니다')) !== null, true);
    });
  });

  await test.case(부족그대로, async () => {
    await test.step('골드 100 에서 [룬 새김 도끼] 구매 시도 후 가방 진입', async () => {
      await verify('상단 바 골드가 "100 G" 로 맞춰진 채 표시된다', await 골드맞추기(100), '100 G', { blocker: true });
      const 목록 = async (): Promise<string> => (await (await 가방창.열기(game)).줄들()).map((줄) => `${줄.이름} ${String(줄.묶음수 ?? 1)}`).join(', ');
      const 앞목록 = await 목록();
      const 상점 = await 상점창.열기(game);
      await 상점.구매('룬 새김 도끼');
      await hud.알림기다리기('골드가 부족합니다');
      const 뒤목록 = await 목록();
      const 골드 = await verify('골드 100 이 그대로 표시된다', await hud.골드글(), '100 G');
      const 가방 = await verify('가방 목록이 그대로 표시된다', 뒤목록, 앞목록);
      await verify('골드 100 과 가방이 그대로 표시된다', 골드 && 가방, true);
    });
  });

  await test.case(구매버튼켜짐, async () => {
    await test.step('[룬 새김 도끼] [구매] 버튼 영역 진입', async () => {
      await verify('상단 바 골드가 "0 G" 로 맞춰진 채 표시된다', await 골드맞추기(0), '0 G', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('[구매] 버튼이 활성화된다', await 상점.구매버튼눌림('룬 새김 도끼'), true);
    });
  });
});
