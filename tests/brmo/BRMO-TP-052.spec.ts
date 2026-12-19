import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { GM전리품줄, 가방개수바뀔때까지, 골드바뀔때까지, 단독던전으로, 새알림띠모으기, 서버가방개수, 서버가방바뀔때까지, 알림들, 처치할때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM보스처치, GM상태, GM순간이동, GM전리품, GM표 } from './helpers/gm.helper.js';
import { 가방속개수 } from './helpers/items.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 처치알림없음 = defineCase({
  tcId: 'BRMO-FN-REWARD-011',
  name: '던전 임프 1마리 처치 후 알림 읽기 시 처치 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 처치골드 = defineCase({
  tcId: 'BRMO-FN-REWARD-012',
  name: '던전 임프 1마리 처치 후 상단 바 골드 읽기 시 상단 바 골드가 처치 전보다 많게 표시된다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 처치수 = defineCase({
  tcId: 'BRMO-FN-REWARD-013',
  name: '던전 임프 1마리 처치 후 "/gm stat" 입력 시 처치 수가 1 늘고 보스처치 수는 그대로 표시된다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 물약없음 = defineCase({
  tcId: 'BRMO-FN-REWARD-004',
  name: '던전 전리품 없음 고정 뒤 임프 1마리 처치 후 물약 읽기 시 가방에 "체력 물약"이 늘지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(GM /gm data bag 결과 줄이 20초 안에 안 떴다)',
  precondition: ['임프 전리품 없음 고정 상태'],
  techniques: ['동등 분할'],
  elements: ['item:체력 물약', 'monster:Imp'],
  params: null,
  expected: null,
});

const 왕관조각 = defineCase({
  tcId: 'BRMO-FN-REWARD-007',
  name: '던전 보스 임프 처치 후 왕관 조각 읽기 시 가방에 "보스의 왕관 조각"이 1개 늘어 표시된다',
  platforms: ['android'],
  precondition: ['보스 전리품 "보스의 왕관 조각" 고정 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:보스의 왕관 조각', 'monster:ImpBoss'],
  params: null,
  expected: null,
});

const 왕관조각없음 = defineCase({
  tcId: 'BRMO-FN-REWARD-008',
  name: '던전 전리품 없음 고정 뒤 보스 임프 처치 후 왕관 조각 읽기 시 가방에 "보스의 왕관 조각"이 늘지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-REWARD-004 가 통과하지 못해 실행되지 않음)',
  precondition: ['보스 전리품 없음 고정 상태'],
  techniques: ['동등 분할'],
  elements: ['item:보스의 왕관 조각', 'monster:ImpBoss'],
  params: null,
  expected: null,
});

const 임프의뿔 = defineCase({
  tcId: 'BRMO-FN-REWARD-001',
  name: '던전 임프 1마리 처치 시 가방에 "임프의 뿔"이 1개 늘어 표시된다',
  platforms: ['android'],
  precondition: ['임프 전리품 "임프의 뿔" 고정 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:임프의 뿔', 'monster:Imp'],
  params: null,
  expected: null,
});

const 임프의뿔없음 = defineCase({
  tcId: 'BRMO-FN-REWARD-002',
  name: '던전 전리품 없음 고정 뒤 임프 1마리 처치 시 가방에 "임프의 뿔"이 늘지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-REWARD-004 가 통과하지 못해 실행되지 않음)',
  precondition: ['임프 전리품 없음 고정 상태'],
  techniques: ['동등 분할'],
  elements: ['item:임프의 뿔', 'monster:Imp'],
  params: null,
  expected: null,
});

const 물약고정 = defineCase({
  tcId: 'BRMO-FN-REWARD-003',
  name: '던전 "체력 물약" 고정으로 임프 1마리 처치 시 가방에 "체력 물약"이 1개 늘어 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-REWARD-004 가 통과하지 못해 실행되지 않음)',
  precondition: ['임프 전리품 "체력 물약" 고정 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:체력 물약', 'monster:Imp'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-052',
  name: '처치 보상 — 던전에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [처치알림없음, 처치골드, 처치수, 왕관조각, 임프의뿔, 왕관조각없음, 임프의뿔없음, 물약고정, 물약없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('전리품 고정을 풀고 봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    if (['로비', '던전'].includes(await 지금장면(game))) await GM전리품(game, 'off');
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 임프하나 = async (): Promise<number> => {
    await 단독던전으로(game, admin, 일반, 0);
    return 한마리만부르기(game, 'imp');
  };

  await test.case(처치알림없음, async () => {
    await test.step('임프 1마리 처치 후 알림 읽기', async () => {
      await verify('임프 1마리 소환 상태', await 임프하나(), 1, { blocker: true });
      const 앞 = await 알림들(game);
      await 처치할때까지(game, 던전화면.임프, 20);
      const 처치알림 = (await 새알림띠모으기(game, 앞, 4)).filter((글) => 글.includes('처치'));
      await verify('처치 알림이 노출되지 않는다', 처치알림.length === 0, true);
    });
  });

  await test.case(처치골드, async () => {
    await test.step('임프 1마리 처치 후 상단 바 골드 읽기', async () => {
      await verify('임프 1마리 소환 상태', await 임프하나(), 1, { blocker: true });
      const 앞 = await new HUD상단바(game).골드();
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('상단 바 골드가 처치 전보다 많게 표시된다', (await 골드바뀔때까지(game, 앞, 10)) > 앞, true);
    });
  });

  await test.case(처치수, async () => {
    await test.step('임프 1마리 처치 후 "/gm stat" 입력', async () => {
      await verify('임프 1마리 소환 상태', await 임프하나(), 1, { blocker: true });
      const 앞 = await GM상태(game);
      await 처치할때까지(game, 던전화면.임프, 20);
      const 뒤 = await GM상태(game);
      const 처치 = await verify('처치 수가 1 늘어 표시된다', Number(뒤['처치']) - Number(앞['처치']), 1);
      const 보스 = await verify('보스처치 수가 그대로 표시된다', Number(뒤['보스처치']) - Number(앞['보스처치']), 0);
      await verify('처치 수가 1 늘고 보스처치 수는 그대로 표시된다', 처치 && 보스, true);
    });
  });

  await test.case(왕관조각, async () => {
    await test.step('보스 임프 처치 후 왕관 조각 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('보스 전리품 "보스의 왕관 조각" 고정 상태', await GM전리품줄(game, '보스의 왕관 조각'), '[GM] loot 보스의 왕관 조각', { blocker: true });
      await GM순간이동(game, 'boss');
      const 앞 = await 서버가방개수(admin, 일반.아이디, '보스의 왕관 조각');
      await GM보스처치(game);
      await verify('가방에 "보스의 왕관 조각"이 1개 늘어 표시된다', (await 서버가방바뀔때까지(admin, 일반.아이디, '보스의 왕관 조각', 앞, 25)) - 앞, 1);
    });
  });

  await test.case(임프의뿔, async () => {
    await test.step('임프 1마리 처치', async () => {
      await 임프하나();
      await verify('임프 전리품 "임프의 뿔" 고정 상태', await GM전리품줄(game, '임프의 뿔'), '[GM] loot 임프의 뿔', { blocker: true });
      const 앞 = 가방속개수(await GM표(game, 'bag'), '임프의 뿔');
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('가방에 "임프의 뿔"이 1개 늘어 표시된다', (await 가방개수바뀔때까지(game, '임프의 뿔', 앞, 12)) - 앞, 1);
    });
  });

  await test.case(왕관조각없음, async () => {
    await test.step('전리품 없음 고정 뒤 보스 임프 처치 후 왕관 조각 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('보스 전리품 없음 고정 상태', await GM전리품줄(game, 'none'), '[GM] loot none', { blocker: true });
      await GM순간이동(game, 'boss');
      const 앞 = await 서버가방개수(admin, 일반.아이디, '보스의 왕관 조각');
      await GM보스처치(game);
      await verify('가방에 "보스의 왕관 조각"이 늘지 않는다', await 서버가방바뀔때까지(admin, 일반.아이디, '보스의 왕관 조각', 앞, 25), 앞);
    });
  });

  await test.case(임프의뿔없음, async () => {
    await test.step('전리품 없음 고정 뒤 임프 1마리 처치', async () => {
      await 임프하나();
      await verify('임프 전리품 없음 고정 상태', await GM전리품줄(game, 'none'), '[GM] loot none', { blocker: true });
      const 앞 = 가방속개수(await GM표(game, 'bag'), '임프의 뿔');
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('가방에 "임프의 뿔"이 늘지 않는다', await 가방개수바뀔때까지(game, '임프의 뿔', 앞, 8), 앞);
    });
  });

  await test.case(물약고정, async () => {
    await test.step('"체력 물약" 고정으로 임프 1마리 처치', async () => {
      await 임프하나();
      await verify('임프 전리품 "체력 물약" 고정 상태', await GM전리품줄(game, '체력 물약'), '[GM] loot 체력 물약', { blocker: true });
      const 앞 = 가방속개수(await GM표(game, 'bag'), '체력 물약');
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('가방에 "체력 물약"이 1개 늘어 표시된다', (await 가방개수바뀔때까지(game, '체력 물약', 앞, 12)) - 앞, 1);
    });
  });

  await test.case(물약없음, async () => {
    await test.step('전리품 없음 고정 뒤 임프 1마리 처치 후 물약 읽기', async () => {
      await 임프하나();
      await verify('임프 전리품 없음 고정 상태', await GM전리품줄(game, 'none'), '[GM] loot none', { blocker: true });
      const 앞 = 가방속개수(await GM표(game, 'bag'), '체력 물약');
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('가방에 "체력 물약"이 늘지 않는다', await 가방개수바뀔때까지(game, '체력 물약', 앞, 8), 앞);
    });
  });
});
