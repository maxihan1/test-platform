import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원, 보스방출현기글, 지금구역, 체력바뀔때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM순간이동 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 포털출현기 = defineCase({
  tcId: 'BRMO-FN-MONSTER-013',
  name: '던전 보스 방 포털 출현기 값 읽기 시 포털 출현기가 동시 10마리 · 웨이브 2번 · 웨이브마다 2마리 · 다시 시작 10초로 표시된다',
  platforms: ['android'],
  precondition: ['보스 방 단독 진입 상태'],
  elements: ['data:보스 방 출현기'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 보스맞음 = defineCase({
  tcId: 'BRMO-FN-MONSTER-010',
  name: '던전 보스 임프 선택 후 [공격] 버튼 선택 시 보스 임프 체력이 500 보다 줄어 표시된다',
  platforms: ['android'],
  precondition: ['보스 임프 1마리 소환 상태'],
  elements: ['monster:ImpBoss'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-007',
  name: '몬스터 — 던전에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [포털출현기, 보스맞음],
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

  await test.case(포털출현기, async () => {
    await test.step('보스 방 포털 출현기 값 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM순간이동(game, 'boss');
      await verify('보스 방 단독 진입 상태', `${await 지금구역(game)} ${String(await 던전인원(admin))}명`, '보스 방 1명', { blocker: true });
      await verify('포털 출현기가 동시 10마리 · 웨이브 2번 · 웨이브마다 2마리 · 다시 시작 10초로 표시된다', await 보스방출현기글(game), '동시 10마리 · 웨이브 2번 · 웨이브마다 2마리 · 다시 시작 10초');
    });
  });

  await test.case(보스맞음, async () => {
    await test.step('보스 임프 선택 후 [공격] 버튼 선택', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await 단독던전으로(game, admin, 일반, 0);
      await verify('보스 임프 1마리 소환 상태', await 한마리만부르기(game, 'boss'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 앞 = await 던전.대상체력(던전화면.보스임프);
      await 던전.대상공격(던전화면.보스임프);
      const 뒤 = await 체력바뀔때까지(game, 던전화면.보스임프, 앞, 10);
      await verify('보스 임프 체력이 500 보다 줄어 표시된다', 뒤 < 500, true);
    });
  });
});
