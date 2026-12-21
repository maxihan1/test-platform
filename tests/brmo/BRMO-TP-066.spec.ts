import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 가방에든개수 } from './helpers/entry.helper.js';
import { 가방개수맞추기 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 안내창 } from './pages/popup.page.js';
import { 상점창 } from './pages/shop.page.js';

const 아홉종 = defineCase({
  tcId: 'BRMO-FN-SHOP-001',
  name: '로비 상점 창 진입 시 상점 상품이 9종 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['로비 화면'],
  elements: ['item:상점 목록'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 안파는것 = defineCase({
  tcId: 'BRMO-FN-SHOP-002',
  name: '상점 창 상품 이름 읽기 시 전설 장비와 "조약돌" 밖의 전리품 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:불꽃의 검', 'item:용비늘 갑옷', 'item:임프의 뿔', 'item:보스의 왕관 조각'],
  params: null,
  expected: null,
});

const 구매확인창 = defineCase({
  tcId: 'BRMO-FN-SHOP-004',
  name: '"조약돌" 줄 [구매] 버튼 선택 후 확인 창 찾기 시 구매 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

const 산것가방 = defineCase({
  tcId: 'BRMO-FN-SHOP-008',
  name: '"녹슨 단검" 줄 [구매] 버튼 선택 후 가방 창 진입 시 가방에 "녹슨 단검"이 1개 표시된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 거절가방 = defineCase({
  tcId: 'BRMO-FN-SHOP-011',
  name: '골드가 모자란 구매 뒤 가방 창 진입 시 가방이 구매 전과 같게 표시된다',
  platforms: ['android'],
  precondition: ['골드 100 상태'],
  techniques: ['동등 분할'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});

const 표차례 = defineCase({
  tcId: 'BRMO-FN-SHOP-014',
  name: '상점 상품 줄 차례 읽기 시 상점 상품 9종이 아이템 표 차례로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:상점 목록'],
  params: null,
  expected: null,
});

const 모자라도켜짐 = defineCase({
  tcId: 'BRMO-FN-SHOP-017',
  name: '골드 100 에서 "룬 새김 도끼" [구매] 버튼 읽기 시 [구매] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['골드 100 상태'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});

const 한번한개 = defineCase({
  tcId: 'BRMO-FN-SHOP-003',
  name: '"조약돌" 줄 [구매] 버튼 한 번 선택 시 가방에 "조약돌"이 1개 늘어 표시된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  elements: ['item:조약돌'],
  params: null,
  expected: null,
});

const 가격빼기1 = defineCase({
  tcId: 'BRMO-FN-SHOP-006',
  name: '골드 79 에서 "녹슨 단검" 줄 [구매] 버튼 선택 시 골드가 79 G 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 79 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 가격딱 = defineCase({
  tcId: 'BRMO-FN-SHOP-007',
  name: '골드 80 에서 "녹슨 단검" 줄 [구매] 버튼 선택 시 골드가 0 G 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 80 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-066',
  name: '상점 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [아홉종, 안파는것, 구매확인창, 산것가방, 거절가방, 표차례, 모자라도켜짐, 한번한개, 가격빼기1, 가격딱],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 바 = new HUD상단바(game);
  const 알림 = new HUD알림(game);

  const 골드맞추기 = async (골드: number): Promise<string> => {
    await GM골드(game, 골드);
    return (await GM상태(game))['골드'] ?? '';
  };

  const 새로연상점 = async (): Promise<상점창> => {
    await 열린창모두닫기(game);
    return 상점창.열기(game);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(아홉종, async () => {
    await test.step('상점 창 진입', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 새로연상점();
      await verify('상점 상품이 9종 표시된다', await 상점.줄수(), 9);
    });
  });

  await test.case(안파는것, async () => {
    await test.step('상점 창 상품 이름 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 이름들 = await (await 새로연상점()).상품이름들();
      const 보인것 = ['불꽃의 검', '용비늘 갑옷', '임프의 뿔', '보스의 왕관 조각'].filter((이름) => 이름들.includes(이름));
      await verify('전설 장비와 "조약돌" 밖의 전리품 줄이 노출되지 않는다', 보인것, []);
    });
  });

  await test.case(구매확인창, async () => {
    await test.step('"조약돌" 줄 [구매] 버튼 선택 후 확인 창 찾기', async () => {
      await verify('골드 600 상태', await 골드맞추기(600), '600', { blocker: true });
      const 상점 = await 새로연상점();
      const 앞 = await 바.골드글();
      await 상점.구매('조약돌');
      await 바뀔때까지(() => 바.골드글(), 앞);
      await verify('구매 확인 창이 노출되지 않는다', await 안내창.떠있나(game), false);
    });
  });

  await test.case(산것가방, async () => {
    await test.step('"녹슨 단검" 줄 [구매] 버튼 선택 후 가방 창 진입', async () => {
      await 가방개수맞추기(game, '녹슨 단검', 0);
      await verify('골드 600 상태', await 골드맞추기(600), '600', { blocker: true });
      const 상점 = await 새로연상점();
      const 앞 = await 바.골드글();
      await 상점.구매('녹슨 단검');
      await 바뀔때까지(() => 바.골드글(), 앞);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 "녹슨 단검"이 1개 표시된다', (await 가방.줄순번들('녹슨 단검')).length, 1);
    });
  });

  await test.case(거절가방, async () => {
    await test.step('골드가 모자란 구매 뒤 가방 창 진입', async () => {
      await verify('골드 100 상태', await 골드맞추기(100), '100', { blocker: true });
      const 상점 = await 새로연상점();
      const 앞알림 = await 알림.알림글들();
      await 상점.구매('룬 새김 도끼');
      await 새알림기다리기(game, 앞알림, '골드');
      const 가방 = await 가방창.열기(game);
      await verify('가방이 구매 전과 같게 표시된다', (await 가방.줄순번들('룬 새김 도끼')).length, 0);
    });
  });

  await test.case(표차례, async () => {
    await test.step('상점 상품 줄 차례 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 새로연상점();
      await verify('상점 상품 9종이 아이템 표 차례로 표시된다', await 상점.상품이름들(), ['녹슨 단검', '강철 롱소드', '룬 새김 도끼', '가죽 갑옷', '사슬 갑옷', '행운의 반지', '현자의 목걸이', '체력 물약', '조약돌']);
    });
  });

  await test.case(모자라도켜짐, async () => {
    await test.step('골드 100 에서 "룬 새김 도끼" [구매] 버튼 읽기', async () => {
      await verify('골드 100 상태', await 골드맞추기(100), '100', { blocker: true });
      const 상점 = await 새로연상점();
      await verify('[구매] 버튼이 활성화된다', await 상점.구매단추가켜졌나('룬 새김 도끼'), true);
    });
  });

  await test.case(한번한개, async () => {
    await test.step('"조약돌" 줄 [구매] 버튼 한 번 선택', async () => {
      await verify('골드 600 상태', await 골드맞추기(600), '600', { blocker: true });
      const 앞수 = await 가방에든개수(game, '조약돌');
      const 상점 = await 새로연상점();
      const 앞 = await 바.골드글();
      await 상점.구매('조약돌');
      await 바뀔때까지(() => 바.골드글(), 앞);
      await verify('가방에 "조약돌"이 1개 늘어 표시된다', await 가방에든개수(game, '조약돌'), 앞수 + 1);
    });
  });

  await test.case(가격빼기1, async () => {
    await test.step('"녹슨 단검" 줄 [구매] 버튼 선택', async () => {
      await verify('골드 79 상태', await 골드맞추기(79), '79', { blocker: true });
      const 상점 = await 새로연상점();
      const 앞알림 = await 알림.알림글들();
      await 상점.구매('녹슨 단검');
      await 새알림기다리기(game, 앞알림, '골드');
      await verify('골드가 79 G 로 표시된다', await 바.골드글(), '79 G');
    });
  });

  await test.case(가격딱, async () => {
    await test.step('골드 80 에서 "녹슨 단검" 줄 [구매] 버튼 선택', async () => {
      await verify('골드 80 상태', await 골드맞추기(80), '80', { blocker: true });
      const 상점 = await 새로연상점();
      const 앞 = await 바.골드글();
      await 상점.구매('녹슨 단검');
      await verify('골드가 0 G 로 표시된다', await 바뀔때까지(() => 바.골드글(), 앞), '0 G');
    });
  });
});
