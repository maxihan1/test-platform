import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원, 보스방포털글, 부른것주소, 입구출현기글, 지금구역, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 방로비로 } from './helpers/game-state.helper.js';
import { GM순간이동 } from './helpers/gm.helper.js';
import { 로비기다리기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 임프이름 = defineCase({
  tcId: 'BRMO-FN-MONSTER-001',
  name: '던전에서 임프 머리 위 글자 읽기 시 임프 머리 위에 이름이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 임프처음체력 = defineCase({
  tcId: 'BRMO-FN-MONSTER-007',
  name: '던전 아무도 안 때린 임프 체력 읽기 시 임프 체력이 15 로 표시된다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 던지는임프처음체력 = defineCase({
  tcId: 'BRMO-FN-MONSTER-008',
  name: '던전 아무도 안 때린 던지는 임프 체력 읽기 시 던지는 임프 체력이 100 으로 표시된다',
  platforms: ['android'],
  precondition: ['던지는 임프 1마리 소환 상태'],
  elements: ['monster:VandalImp'],
  params: null,
  expected: null,
});

const 보스처음체력 = defineCase({
  tcId: 'BRMO-FN-MONSTER-009',
  name: '던전 아무도 안 때린 보스 임프 체력 읽기 시 보스 임프 체력이 500 으로 표시된다',
  platforms: ['android'],
  precondition: ['보스 임프 1마리 소환 상태'],
  elements: ['monster:ImpBoss'],
  params: null,
  expected: null,
});

const 입구출현기 = defineCase({
  tcId: 'BRMO-FN-MONSTER-011',
  name: '던전 입구 임프 출현기 값 읽기 시 임프 출현기가 동시 10마리 · 웨이브 2번 · 웨이브마다 1마리 · 다시 시작 10초로 표시된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  elements: ['data:임프 출현기'],
  params: null,
  expected: null,
});

const 보스방포털 = defineCase({
  tcId: 'BRMO-FN-MONSTER-012',
  name: '던전 보스 방 포털 값 읽기 시 보스 방 포털이 체력 1 · 수정 2개 · 잠듦 180초로 표시된다',
  platforms: ['android'],
  precondition: ['보스 방 단독 진입 상태'],
  elements: ['data:보스 방 포털'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-006',
  name: '몬스터 — 던전에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [임프이름, 임프처음체력, 던지는임프처음체력, 보스처음체력, 입구출현기, 보스방포털],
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

  await test.case(임프이름, async () => {
    await test.step('던전에서 임프 머리 위 글자 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 내이름 = await 던전.내초상화이름();
      const 다른이름 = (await 던전.머리위이름들()).filter((이름) => 이름 !== 내이름);
      await verify('임프 머리 위에 이름이 노출되지 않는다', 다른이름.length === 0, true);
    });
  });

  await test.case(임프처음체력, async () => {
    await test.step('아무도 안 때린 임프 체력 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      await verify('임프 체력이 15 로 표시된다', await (await 던전화면.열기(game)).대상체력(던전화면.임프), 15);
    });
  });

  await test.case(던지는임프처음체력, async () => {
    await test.step('아무도 안 때린 던지는 임프 체력 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던지는 임프 1마리 소환 상태', await 한마리만부르기(game, 'thrower'), 1, { blocker: true });
      await verify('던지는 임프 체력이 100 으로 표시된다', await (await 던전화면.열기(game)).대상체력(부른것주소('thrower')), 100);
    });
  });

  await test.case(보스처음체력, async () => {
    await test.step('아무도 안 때린 보스 임프 체력 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('보스 임프 1마리 소환 상태', await 한마리만부르기(game, 'boss'), 1, { blocker: true });
      await verify('보스 임프 체력이 500 으로 표시된다', await (await 던전화면.열기(game)).대상체력(던전화면.보스임프), 500);
    });
  });

  await test.case(입구출현기, async () => {
    await test.step('던전 입구 임프 출현기 값 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', `${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '던전 1명', { blocker: true });
      await verify('임프 출현기가 동시 10마리 · 웨이브 2번 · 웨이브마다 1마리 · 다시 시작 10초로 표시된다', await 입구출현기글(game), '동시 10마리 · 웨이브 2번 · 웨이브마다 1마리 · 다시 시작 10초');
    });
  });

  await test.case(보스방포털, async () => {
    await test.step('보스 방 포털 값 읽기', async () => {
      await 방로비로(admin);
      await 로비기다리기(game);
      await 단독던전으로(game, admin, 일반, 0);
      await GM순간이동(game, 'boss');
      await verify('보스 방 단독 진입 상태', `${await 지금구역(game)} ${String(await 던전인원(admin))}명`, '보스 방 1명', { blocker: true });
      await verify('보스 방 포털이 체력 1 · 수정 2개 · 잠듦 180초로 표시된다', await 보스방포털글(game), '체력 1 · 수정 2개 · 잠듦 180초');
    });
  });
});
