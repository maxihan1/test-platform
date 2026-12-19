import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 단독던전으로, 몬스터줄글, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { GM레벨, GM상태, GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 최고레벨임프 = defineCase({
  tcId: 'BRMO-FN-MONSTER-006',
  name: '로비 레벨 30 에서 "/gm data monster" 입력 시 임프 체력이 레벨이 올라도 그대로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['monster:Imp', 'level:30'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 임프줄 = defineCase({
  tcId: 'BRMO-FN-MONSTER-002',
  name: '로비 채팅 칸에 "/gm data monster" 입력 후 임프 줄 읽기 시 임프 줄이 체력 15 · 근접 공격 피해 15 · 사거리 2 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 던지는임프줄 = defineCase({
  tcId: 'BRMO-FN-MONSTER-003',
  name: '로비 "/gm data monster" 의 던지는 임프 줄 읽기 시 던지는 임프 줄이 체력 100 · 던지기 피해 15 · 사거리 8 · 재사용 4초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['monster:VandalImp'],
  params: null,
  expected: null,
});

const 보스근접줄 = defineCase({
  tcId: 'BRMO-FN-MONSTER-004',
  name: '로비 "/gm data monster" 의 보스 임프 근접 공격 줄 읽기 시 보스 임프 줄이 체력 500 · 근접 공격 피해 30 · 사거리 4.5 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['monster:ImpBoss'],
  params: null,
  expected: null,
});

const 보스돌진줄 = defineCase({
  tcId: 'BRMO-FN-MONSTER-005',
  name: '로비 "/gm data monster" 의 보스 임프 돌진 줄 읽기 시 보스 임프 돌진이 피해 30 · 사거리 15 · 재사용 7.5초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['monster:ImpBoss'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-122',
  name: '몬스터 — 레벨 30 에서 임프 체력을 보고 로비에서 몬스터 표를 읽는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [최고레벨임프, 임프줄, 던지는임프줄, 보스근접줄, 보스돌진줄],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(최고레벨임프, async () => {
    await test.step('레벨 30 에서 "/gm data monster" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await 한마리만부르기(game, 'imp');
      await GM레벨(game, 30);
      await verify('레벨 30 상태', (await GM상태(game))['레벨'] ?? null, '30', { blocker: true });
      await verify('임프 체력이 레벨이 올라도 그대로 표시된다', await (await 던전화면.열기(game)).대상체력(던전화면.임프), 15);
    });
  });

  await test.case(임프줄, async () => {
    await test.step('채팅 칸에 "/gm data monster" 입력 후 임프 줄 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'monster');
      await verify('임프 줄이 체력 15 · 근접 공격 피해 15 · 사거리 2 · 재사용 0초로 표시된다', 몬스터줄글(표['임프(Imp)'], 0, '근접 공격'), '체력 15 · 근접 공격 피해 15 · 사거리 2 · 재사용 0초');
    });
  });

  await test.case(던지는임프줄, async () => {
    await test.step('"/gm data monster" 의 던지는 임프 줄 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'monster');
      await verify('던지는 임프 줄이 체력 100 · 던지기 피해 15 · 사거리 8 · 재사용 4초로 표시된다', 몬스터줄글(표['던지는 임프(VandalImp)'], 0, '던지기'), '체력 100 · 던지기 피해 15 · 사거리 8 · 재사용 4초');
    });
  });

  await test.case(보스근접줄, async () => {
    await test.step('"/gm data monster" 의 보스 임프 근접 공격 줄 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'monster');
      await verify('보스 임프 줄이 체력 500 · 근접 공격 피해 30 · 사거리 4.5 · 재사용 0초로 표시된다', 몬스터줄글(표['보스 임프(ImpBoss)'], 0, '근접 공격'), '체력 500 · 근접 공격 피해 30 · 사거리 4.5 · 재사용 0초');
    });
  });

  await test.case(보스돌진줄, async () => {
    await test.step('"/gm data monster" 의 보스 임프 돌진 줄 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'monster');
      await verify('보스 임프 돌진이 피해 30 · 사거리 15 · 재사용 7.5초로 표시된다', 몬스터줄글(표['보스 임프(ImpBoss)'], 1, null), '피해 30 · 사거리 15 · 재사용 7.5초');
    });
  });
});
