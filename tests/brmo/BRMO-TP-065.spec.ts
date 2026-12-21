import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 상점창 } from './pages/shop.page.js';

const 재화하나 = defineCase({
  tcId: 'BRMO-FN-GOLD-001',
  name: '로비 상단 바 재화 표시 읽기 시 상단 바 재화가 골드 하나로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 천단위 = defineCase({
  tcId: 'BRMO-FN-GOLD-005',
  name: '로비 상단 바 골드 읽기 시 상단 바 골드가 "1,250 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 1250 상태'],
  params: null,
  expected: null,
});

const 영골드 = defineCase({
  tcId: 'BRMO-FN-GOLD-006',
  name: '상점에서 "체력 물약" 구매 시 골드가 0 G 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 30 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 길드비용 = defineCase({
  tcId: 'BRMO-FN-GOLD-007',
  name: '길드 이름 입력 후 [만들기 · 500G] 버튼 선택 시 골드가 100 G 로 표시된다',
  platforms: ['android'],
  precondition: ['길드 없음 · 골드 600 상태'],
  params: null,
  expected: null,
});

const 처음골드로둘 = defineCase({
  tcId: 'BRMO-FN-GOLD-008',
  name: '"녹슨 단검" · "가죽 갑옷" 차례로 구매 시 골드가 20 G 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 200 상태'],
  elements: ['item:녹슨 단검', 'item:가죽 갑옷'],
  params: null,
  expected: null,
});

const 처음골드로반지 = defineCase({
  tcId: 'BRMO-FN-GOLD-009',
  name: '골드 200 에서 "행운의 반지" 구매 시 "행운의 반지" 를 살 수 없어 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['골드 200 상태'],
  elements: ['item:행운의 반지'],
  params: null,
  expected: null,
});

const 이백골드 = defineCase({
  tcId: 'BRMO-FN-GOLD-002',
  name: '골드 200 상태에서 상단 바 골드 읽기 시 상단 바 골드가 "200 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['골드 200 상태'],
  params: null,
  expected: null,
});

const 상점보유골드 = defineCase({
  tcId: 'BRMO-FN-GOLD-003',
  name: '상점 창 보유 골드 줄 읽기 시 상점 보유 골드 줄이 "보유 골드 200" 으로 표시된다',
  platforms: ['android'],
  precondition: ['골드 200 상태'],
  params: null,
  expected: null,
});

const 가방골드 = defineCase({
  tcId: 'BRMO-FN-GOLD-004',
  name: '가방 창 골드 줄 읽기 시 가방 골드 줄이 "골드 200" 으로 표시된다',
  platforms: ['android'],
  precondition: ['골드 200 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-065',
  name: '골드 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [재화하나, 천단위, 영골드, 길드비용, 처음골드로둘, 처음골드로반지, 이백골드, 상점보유골드, 가방골드],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 바 = new HUD상단바(game);
  const 알림 = new HUD알림(game);

  const 골드맞추기 = async (골드: number): Promise<string> => {
    await GM골드(game, 골드);
    return (await GM상태(game))['골드'] ?? '';
  };

  const 사고골드글 = async (상점: 상점창, 이름: string): Promise<string> => {
    const 앞 = await 바.골드글();
    await 상점.구매(이름);
    return 바뀔때까지(() => 바.골드글(), 앞);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(재화하나, async () => {
    await test.step('상단 바 재화 표시 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 남은글 = await 바.재화글들();
      for (const 뺄글 of [await 바.레벨이름글(), await 바.경험치글()]) {
        const 자리 = 남은글.indexOf(뺄글);
        if (자리 >= 0) 남은글.splice(자리, 1);
      }
      await verify('상단 바 재화가 골드 하나로 표시된다', 남은글, [await 바.골드글()]);
    });
  });

  await test.case(천단위, async () => {
    await test.step('상단 바 골드 읽기', async () => {
      await verify('골드 1250 상태', await 골드맞추기(1250), '1250', { blocker: true });
      await verify('상단 바 골드가 "1,250 G" 로 표시된다', await 바.골드글(), '1,250 G');
    });
  });

  await test.case(영골드, async () => {
    await test.step('상점에서 "체력 물약" 구매', async () => {
      await verify('골드 30 상태', await 골드맞추기(30), '30', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('골드가 0 G 로 표시된다', await 사고골드글(상점, '체력 물약'), '0 G');
    });
  });

  await test.case(길드비용, async () => {
    await test.step('길드 이름 입력 후 [만들기 · 500G] 버튼 선택', async () => {
      const 골드 = await verify('서버 골드가 600 으로 표시된다', await 골드맞추기(600), '600', { blocker: true });
      const 길드 = await 길드창.열기(game);
      const 길드없음 = await verify('길드 창에 길드 없음 화면이 표시된다', await 길드.길드있음(), false, { blocker: true });
      await verify('길드 없음 · 골드 600 상태', 골드 && 길드없음, true, { blocker: true });
      const 앞 = await 바.골드글();
      await 길드.만들기(`QA${String(Date.now()).slice(-8)}`);
      await verify('골드가 100 G 로 표시된다', await 바뀔때까지(() => 바.골드글(), 앞), '100 G');
    });
  });

  await test.case(처음골드로둘, async () => {
    await test.step('"녹슨 단검" · "가죽 갑옷" 차례로 구매', async () => {
      await verify('골드 200 상태', await 골드맞추기(200), '200', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 사고골드글(상점, '녹슨 단검');
      await verify('골드가 20 G 로 표시된다', await 사고골드글(상점, '가죽 갑옷'), '20 G');
    });
  });

  await test.case(처음골드로반지, async () => {
    await test.step('골드 200 에서 "행운의 반지" 구매', async () => {
      await verify('골드 200 상태', await 골드맞추기(200), '200', { blocker: true });
      const 상점 = await 상점창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 상점.구매('행운의 반지');
      await verify('"행운의 반지" 를 살 수 없어 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '골드'), '골드가 부족합니다');
    });
  });

  await test.case(이백골드, async () => {
    await test.step('골드 200 상태에서 상단 바 골드 읽기', async () => {
      await verify('골드 200 상태', await 골드맞추기(200), '200', { blocker: true });
      await verify('상단 바 골드가 "200 G" 로 표시된다', await 바.골드글(), '200 G');
    });
  });

  await test.case(상점보유골드, async () => {
    await test.step('상점 창 보유 골드 줄 읽기', async () => {
      await verify('골드 200 상태', await 골드맞추기(200), '200', { blocker: true });
      const 상점 = await 상점창.열기(game);
      const 글 = await 상점.보유골드글();
      const 단위없음 = await verify('보유 골드 숫자 뒤에 단위가 붙지 않는다', /\d([^\d]*)$/.exec(글)?.[1]?.trim() || null, null);
      const 같음 = await verify('보유 골드 줄 글이 "보유 골드 200" 으로 표시된다', 글, '보유 골드 200');
      await verify('상점 보유 골드 줄이 "보유 골드 200" 으로 표시된다', 단위없음 && 같음, true);
    });
  });

  await test.case(가방골드, async () => {
    await test.step('가방 창 골드 줄 읽기', async () => {
      await verify('골드 200 상태', await 골드맞추기(200), '200', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 글 = await 가방.능력줄글();
      const 단위없음 = await verify('가방 골드 숫자 뒤에 단위가 붙지 않는다', /\d([^\d]*)$/.exec(글)?.[1]?.trim() || null, null);
      const 같음 = await verify('가방 능력 줄 글에 "골드 200" 이 표시된다', 글, '골드 200');
      await verify('가방 골드 줄이 "골드 200" 으로 표시된다', 단위없음 && 같음, true);
    });
  });
});
