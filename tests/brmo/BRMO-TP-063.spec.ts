import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 안내창부품 } from './components/popup.component.js';
import { GM골드, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 아이템수기다리기 } from './helpers/ops-wait.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 물약판매가 = defineCase({
  tcId: 'BRMO-FN-SELL-014',
  name: '[가방] 창 [체력 물약] 줄 판매 버튼 영역 진입 시 체력 물약 판매 버튼이 "판매 7G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 보유 · 가방 창 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 단검판매가 = defineCase({
  tcId: 'BRMO-FN-SELL-004',
  name: '[가방] 창 [녹슨 단검] 줄 판매 버튼 영역 진입 시 녹슨 단검 판매 버튼이 "판매 20G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 보유 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 판매골드 = defineCase({
  tcId: 'BRMO-FN-SELL-001',
  name: '[가방] 창 [판매 20G] 버튼 선택 시 골드가 220 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 · 녹슨 단검 보유 상태'],
  params: null,
  expected: null,
});

const 하나만 = defineCase({
  tcId: 'BRMO-FN-SELL-002',
  name: '[가방] 창 [녹슨 단검] 판매 1번 선택 시 녹슨 단검이 1개만 줄어든다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 2개 보유 상태'],
  params: null,
  expected: null,
});

const 확인창없음 = defineCase({
  tcId: 'BRMO-FN-SELL-003',
  name: '[가방] 창 [녹슨 단검] 판매 버튼 선택 시 판매 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 보유 상태'],
  params: null,
  expected: null,
});

const 판매알림 = defineCase({
  tcId: 'BRMO-FN-SELL-010',
  name: '[가방] 창 녹슨 단검 판매 후 알림 대기 시 "녹슨 단검 판매 +20 골드" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 보유 상태'],
  params: null,
  expected: null,
});

const 줄사라짐 = defineCase({
  tcId: 'BRMO-FN-SELL-009',
  name: '[가방] 창 마지막 녹슨 단검 판매 시 가방 목록에서 [녹슨 단검] 줄이 사라진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 1개 보유 상태'],
  params: null,
  expected: null,
});

const 서버반영 = defineCase({
  tcId: 'BRMO-FN-SELL-011',
  name: '녹슨 단검 판매 저장 뒤 운영 API 캐릭터 아이템 읽기 시 운영 API 아이템에 녹슨 단검이 없다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 판매 후 저장 완료 상태'],
  params: null,
  expected: null,
});

const 최소판매가 = defineCase({
  tcId: 'BRMO-FN-SELL-008',
  name: '[가방] 창 [조약돌] 판매 시 골드가 1 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 조약돌 보유 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 빠른두번 = defineCase({
  tcId: 'BRMO-FN-DUP-002',
  name: '[가방] 창 [체력 물약] 판매 버튼 빠르게 2번 선택 시 체력 물약 1개만 팔리고 골드가 7 만 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 1개 보유 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-063',
  name: '로비 가방에서 녹슨 단검 · 조약돌 · 체력 물약을 팔며 판매 버튼 · 판매가 · 알림 · 골드를 보고 빠르게 두 번 팔아 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [물약판매가, 단검판매가, 판매골드, 하나만, 확인창없음, 판매알림, 줄사라짐, 서버반영, 최소판매가, 빠른두번],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);
  const 사기 = async (이름: string, 가격: number): Promise<void> => {
    await GM골드(game, 가격);
    await hud.골드글기다리기(`${String(가격)} G`);
    const 상점 = await 상점창.열기(game);
    await 상점.구매(이름);
    await hud.골드글기다리기('0 G');
    await 상점.닫기();
  };
  const 단검수맞추기 = async (수: number): Promise<void> => {
    while ((await (await 가방창.열기(game)).개수('녹슨 단검')) < 수) await 사기('녹슨 단검', 80);
    const 가방 = await 가방창.열기(game);
    while ((await 가방.개수('녹슨 단검')) > 수) await 가방.판매('녹슨 단검');
  };

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(물약판매가, async () => {
    await test.step('[체력 물약] 줄 판매 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [체력 물약] 줄이 있는 채 표시된다', (await 가방.이름줄들('체력 물약')).length > 0, true, { blocker: true });
      await verify('체력 물약 판매 버튼이 "판매 7G" 로 표시된다', await 가방.판매버튼글('체력 물약'), '판매 7G');
    });
  });

  await test.case(단검판매가, async () => {
    await test.step('[녹슨 단검] 줄 판매 버튼 영역 진입', async () => {
      await 단검수맞추기(1);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 1개 있는 채 표시된다', await 가방.개수('녹슨 단검'), 1, { blocker: true });
      await verify('녹슨 단검 판매 버튼이 "판매 20G" 로 표시된다', await 가방.판매버튼글('녹슨 단검'), '판매 20G');
    });
  });

  await test.case(판매골드, async () => {
    await test.step('가방 창 [판매 20G] 버튼 선택', async () => {
      await 단검수맞추기(1);
      await GM골드(game, 200);
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await hud.골드글기다리기('200 G'), '200 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await 가방.판매('녹슨 단검');
      await verify('골드가 220 으로 표시된다', await hud.골드글기다리기('220 G'), '220 G');
    });
  });

  await test.case(하나만, async () => {
    await test.step('[녹슨 단검] 판매 1번 선택', async () => {
      await 단검수맞추기(2);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 2개 있는 채 표시된다', await 가방.개수('녹슨 단검'), 2, { blocker: true });
      await 가방.판매('녹슨 단검');
      await verify('녹슨 단검이 1개만 줄어든다', await 가방.개수('녹슨 단검'), 1);
    });
  });

  await test.case(확인창없음, async () => {
    await test.step('[녹슨 단검] 판매 버튼 선택', async () => {
      await 단검수맞추기(1);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 1개 있는 채 표시된다', await 가방.개수('녹슨 단검'), 1, { blocker: true });
      await 가방.판매('녹슨 단검');
      await hud.알림기다리기('녹슨 단검 판매');
      const 바로 = await verify('판매 버튼 한 번 선택만으로 녹슨 단검이 0개로 줄어든다', await 가방.개수('녹슨 단검'), 0);
      const 창없음 = await verify('판매 뒤 확인 창이 떠 있지 않다', await new 안내창부품(game).떴나(), false);
      await verify('판매 확인 창이 노출되지 않는다', 바로 && 창없음, true);
    });
  });

  await test.case(판매알림, async () => {
    await test.step('녹슨 단검 판매 후 알림 대기', async () => {
      await 단검수맞추기(1);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 1개 있는 채 표시된다', await 가방.개수('녹슨 단검'), 1, { blocker: true });
      await 가방.판매('녹슨 단검');
      await verify('"녹슨 단검 판매 +20 골드" 알림이 노출된다', (await hud.알림기다리기('녹슨 단검 판매 +20 골드')) !== null, true);
    });
  });

  await test.case(줄사라짐, async () => {
    await test.step('마지막 녹슨 단검 판매', async () => {
      await 단검수맞추기(1);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 1개 있는 채 표시된다', await 가방.개수('녹슨 단검'), 1, { blocker: true });
      await 가방.판매('녹슨 단검');
      await verify('가방 목록에서 [녹슨 단검] 줄이 사라진다', (await 가방.이름줄들('녹슨 단검')).length, 0);
    });
  });

  await test.case(서버반영, async () => {
    await test.step('운영 API 캐릭터 아이템 읽기', async () => {
      await 단검수맞추기(1);
      await verify('운영 API 아이템에 녹슨 단검이 1개 있다', await 아이템수기다리기(admin, '일반 회원', '녹슨 단검', 1), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await 가방.판매('녹슨 단검');
      await 가방.개수기다리기('녹슨 단검', 0);
      await verify('운영 API 아이템에 녹슨 단검이 없다', await 아이템수기다리기(admin, '일반 회원', '녹슨 단검', 0), 0);
    });
  });

  await test.case(최소판매가, async () => {
    await test.step('[조약돌] 판매', async () => {
      await 사기('조약돌', 3);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 조약돌이 1개 이상 있는 채 표시된다', (await 가방.개수기다리기('조약돌', 1)) >= 1, true, { blocker: true });
      await verify('상단 바 골드가 "0 G" 로 맞춰진 채 표시된다', await hud.골드글(), '0 G', { blocker: true });
      await 가방.판매('조약돌');
      await verify('골드가 1 늘어난다', await hud.골드글기다리기('1 G'), '1 G');
    });
  });

  await test.case(빠른두번, async () => {
    await test.step('[체력 물약] 판매 버튼 빠르게 2번 선택', async () => {
      const 비우기 = await 가방창.열기(game);
      while ((await 비우기.개수('체력 물약')) > 1) await 비우기.판매('체력 물약');
      await GM골드(game, 100);
      await verify('상단 바 골드가 "100 G" 로 맞춰진 채 표시된다', await hud.골드글기다리기('100 G'), '100 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('가방에 체력 물약이 1개 있는 채 표시된다', await 가방.개수('체력 물약'), 1, { blocker: true });
      await 가방.빠르게두번판매('체력 물약');
      const 두번 = await verify('몇 초 지나도 골드가 114 로 늘지 않는다', (await hud.골드글기다리기('114 G', 4_000)) !== '114 G', true);
      const 골드 = await verify('골드가 7 늘어 107 로 표시된다', await hud.골드글기다리기('107 G'), '107 G');
      const 수 = await verify('체력 물약이 0개로 표시된다', await 가방.개수기다리기('체력 물약', 0), 0);
      await verify('체력 물약 1개만 팔리고 골드가 7 만 늘어난다', 두번 && 골드 && 수, true);
    });
  });
});
