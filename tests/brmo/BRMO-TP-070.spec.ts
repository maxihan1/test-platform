import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 가방개수맞추기, 가방속개수, 우편받아두기, 장착칸비우기, 장착해두기, 저장될때까지 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 캐릭터읽기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 안내창 } from './pages/popup.page.js';

const 판매확인창 = defineCase({
  tcId: 'BRMO-FN-SELL-003',
  name: '가방 [판매] 버튼 선택 후 확인 창 찾기 시 판매 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 3개 보유 상태'],
  elements: ['item:체력 물약'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 운영툴기록 = defineCase({
  tcId: 'BRMO-FN-SELL-011',
  name: '"녹슨 단검" 판매 후 운영툴 캐릭터 읽기 시 운영툴 캐릭터 가방에 "녹슨 단검"이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 1개 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 장착판매단추 = defineCase({
  tcId: 'BRMO-FN-SELL-013',
  name: '가방 창 장착 칸 [판매] 버튼 찾기 시 장착한 "녹슨 단검"의 [판매] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 한개씩 = defineCase({
  tcId: 'BRMO-FN-SELL-002',
  name: '"녹슨 단검" 첫 줄 [판매] 버튼 한 번 선택 시 "녹슨 단검" 줄이 1줄 남아 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 2개 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 물약판매골드 = defineCase({
  tcId: 'BRMO-FN-SELL-004',
  name: '"체력 물약" 1개 판매 시 골드가 판매 전보다 늘어 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 3개 · 골드 200 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 전설판매 = defineCase({
  tcId: 'BRMO-FN-SELL-007',
  name: '"불꽃의 검" 1개 판매 시 골드가 판매 전보다 늘어 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "불꽃의 검" 보유 · 골드 200 상태'],
  elements: ['item:불꽃의 검'],
  params: null,
  expected: null,
});

const 최소판매가 = defineCase({
  tcId: 'BRMO-FN-SELL-008',
  name: '"조약돌" 1개 판매 시 골드가 201 G 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "조약돌" 보유 · 골드 200 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

const 팔면사라짐 = defineCase({
  tcId: 'BRMO-FN-SELL-009',
  name: '"녹슨 단검" 판매 시 가방에 "녹슨 단검"이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 1개 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 판매알림 = defineCase({
  tcId: 'BRMO-FN-SELL-010',
  name: '"체력 물약" 판매 후 알림 읽기 시 "체력 물약" 판매 알림이 노출된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 3개 보유 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 물약판매단추 = defineCase({
  tcId: 'BRMO-FN-SELL-015',
  name: '가방 "체력 물약" 판매 버튼 글 읽기 시 "체력 물약" 판매 버튼이 "판매 7G" 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 보유 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-070',
  name: '판매 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [판매확인창, 운영툴기록, 장착판매단추, 한개씩, 물약판매골드, 전설판매, 최소판매가, 팔면사라짐, 판매알림, 물약판매단추],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 바 = new HUD상단바(game);
  const 알림 = new HUD알림(game);

  const 맞추고세기 = async (이름: string, 수: number): Promise<number> => {
    await GM골드(game, 1000);
    await 장착칸비우기(game, ['무기']);
    await 가방개수맞추기(game, 이름, 수);
    return 가방속개수(await GM표(game, 'bag'), 이름);
  };

  const 팔고골드글 = async (이름: string): Promise<string> => {
    const 가방 = await 가방창.열기(game);
    const 앞 = await 바.골드글();
    await 가방.판매(이름);
    return 바뀔때까지(() => 바.골드글(), 앞);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(판매확인창, async () => {
    await test.step('[판매] 버튼 선택 후 확인 창 찾기', async () => {
      await verify('가방에 "체력 물약" 3개 보유 상태', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      await 팔고골드글('체력 물약');
      await verify('판매 확인 창이 노출되지 않는다', await 안내창.떠있나(game), false);
    });
  });

  await test.case(운영툴기록, async () => {
    await test.step('"녹슨 단검" 판매 후 운영툴 캐릭터 읽기', async () => {
      await verify('가방에 "녹슨 단검" 1개 보유 상태', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.줄이름들();
      await 가방.판매('녹슨 단검');
      await 바뀔때까지(() => 가방.줄이름들(), 앞);
      await verify('저장 대기가 "아니오" 로 표시된다', await 저장될때까지(game), '아니오', { blocker: true });
      await verify('운영툴 캐릭터 가방에 "녹슨 단검"이 노출되지 않는다', (await 캐릭터읽기(admin, 둘째.아이디)).가방['녹슨 단검'] ?? 0, 0);
    });
  });

  await test.case(장착판매단추, async () => {
    await test.step('가방 창 장착 칸 [판매] 버튼 찾기', async () => {
      await GM골드(game, 1000);
      await 장착해두기(game, '녹슨 단검', '무기');
      await verify('"녹슨 단검" 장착 상태', (await (await 가방창.열기(game)).장착칸('무기')).이름, '녹슨 단검', { blocker: true });
      const 칸 = await (await 가방창.열기(game)).장착칸('무기');
      await verify('장착한 "녹슨 단검"의 [판매] 버튼이 노출되지 않는다', 칸.단추들.filter((단추) => 단추.startsWith('판매')).length, 0);
    });
  });

  await test.case(한개씩, async () => {
    await test.step('"녹슨 단검" 첫 줄 [판매] 버튼 한 번 선택', async () => {
      await verify('가방에 "녹슨 단검" 2개 보유 상태', await 맞추고세기('녹슨 단검', 2), 2, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.줄이름들();
      await 가방.판매('녹슨 단검', 0);
      await 바뀔때까지(() => 가방.줄이름들(), 앞);
      await verify('"녹슨 단검" 줄이 1줄 남아 표시된다', (await 가방.줄순번들('녹슨 단검')).length, 1);
    });
  });

  await test.case(물약판매골드, async () => {
    await test.step('"체력 물약" 1개 판매', async () => {
      const 물약 = await verify('서버 가방에 "체력 물약"이 3개 표시된다', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('가방에 "체력 물약" 3개 · 골드 200 상태', 물약 && 골드, true, { blocker: true });
      await verify('골드가 판매 전보다 늘어 표시된다', await 팔고골드글('체력 물약'), '207 G');
    });
  });

  await test.case(전설판매, async () => {
    await test.step('"불꽃의 검" 1개 판매', async () => {
      await 장착칸비우기(game, ['무기']);
      if (가방속개수(await GM표(game, 'bag'), '불꽃의 검') === 0) await 우편받아두기(game, admin, 둘째.아이디, 'QA070 불꽃의 검', [{ itemName: '불꽃의 검', quantity: 1 }]);
      const 검 = await verify('서버 가방에 "불꽃의 검"이 1개 표시된다', 가방속개수(await GM표(game, 'bag'), '불꽃의 검'), 1, { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('가방에 "불꽃의 검" 보유 · 골드 200 상태', 검 && 골드, true, { blocker: true });
      await verify('골드가 판매 전보다 늘어 표시된다', await 팔고골드글('불꽃의 검'), '700 G');
    });
  });

  await test.case(최소판매가, async () => {
    await test.step('"조약돌" 1개 판매', async () => {
      const 조약돌 = await verify('서버 가방에 "조약돌"이 1개 표시된다', await 맞추고세기('조약돌', 1), 1, { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('가방에 "조약돌" 보유 · 골드 200 상태', 조약돌 && 골드, true, { blocker: true });
      await verify('골드가 201 G 로 표시된다', await 팔고골드글('조약돌'), '201 G');
    });
  });

  await test.case(팔면사라짐, async () => {
    await test.step('"녹슨 단검" 판매', async () => {
      await verify('가방에 "녹슨 단검" 1개 보유 상태', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.줄이름들();
      await 가방.판매('녹슨 단검');
      const 뒤 = await 바뀔때까지(() => 가방.줄이름들(), 앞);
      await verify('가방에 "녹슨 단검"이 노출되지 않는다', 뒤.filter((이름) => 이름 === '녹슨 단검').length, 0);
    });
  });

  await test.case(판매알림, async () => {
    await test.step('"체력 물약" 판매 후 알림 읽기', async () => {
      await verify('가방에 "체력 물약" 3개 보유 상태', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 가방.판매('체력 물약');
      await verify('"체력 물약" 판매 알림이 노출된다', await 새알림기다리기(game, 앞알림, '판매'), '체력 물약 판매 +7 골드');
    });
  });

  await test.case(물약판매단추, async () => {
    await test.step('가방 "체력 물약" 판매 버튼 글 읽기', async () => {
      await verify('가방에 "체력 물약" 보유 상태', (await 맞추고세기('체력 물약', 3)) > 0, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"체력 물약" 판매 버튼이 "판매 7G" 로 표시된다', await 가방.판매단추글('체력 물약'), '판매 7G');
    });
  });
});
