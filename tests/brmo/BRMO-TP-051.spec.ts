import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 새알림띠기다리기, 알림들, 처치할때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM경험치, GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 최고경험치 = defineCase({
  tcId: 'BRMO-FN-LEVEL-009',
  name: '던전 레벨 30 에서 임프 1마리 처치 후 경험치 읽기 시 경험치가 처치 전보다 많게 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['level:30', 'monster:Imp'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 최고레벨유지 = defineCase({
  tcId: 'BRMO-FN-LEVEL-010',
  name: '던전 레벨 30 에서 임프 1마리 처치 후 레벨 읽기 시 레벨이 30 으로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['level:30', 'monster:Imp'],
  params: null,
  expected: null,
});

const 레벨업알림 = defineCase({
  tcId: 'BRMO-FN-LEVEL-005',
  name: '던전 임프 1마리 처치 시 "레벨 업! Lv." 알림이 노출된다',
  platforms: ['android'],
  precondition: ['레벨 업 직전 경험치 상태'],
  elements: ['level:2', 'monster:Imp'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-051',
  name: '레벨 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [최고경험치, 최고레벨유지, 레벨업알림],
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

  const 임프만두고레벨 = async (레벨: number): Promise<Record<string, string>> => {
    await 단독던전으로(game, admin, 일반, 0);
    await 한마리만부르기(game, 'imp');
    await GM레벨(game, 레벨);
    return GM상태(game);
  };

  await test.case(최고경험치, async () => {
    await test.step('레벨 30 에서 임프 1마리 처치 후 경험치 읽기', async () => {
      const 앞 = await 임프만두고레벨(30);
      await verify('레벨 30 상태', 앞['레벨'] ?? null, '30', { blocker: true });
      await 처치할때까지(game, 던전화면.임프, 20);
      const 뒤 = await GM상태(game);
      await verify('경험치가 처치 전보다 많게 표시된다', Number(뒤['경험치']) > Number(앞['경험치']), true);
    });
  });

  await test.case(최고레벨유지, async () => {
    await test.step('레벨 30 에서 임프 1마리 처치 후 레벨 읽기', async () => {
      const 앞 = await 임프만두고레벨(30);
      await verify('레벨 30 상태', 앞['레벨'] ?? null, '30', { blocker: true });
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('레벨이 30 으로 표시된다', (await GM상태(game))['레벨'] ?? null, '30');
    });
  });

  await test.case(레벨업알림, async () => {
    await test.step('임프 1마리 처치', async () => {
      await 임프만두고레벨(1);
      await GM경험치(game, 99);
      const 상태 = await GM상태(game);
      await verify('레벨 업 직전 경험치 상태', `레벨 ${상태['레벨'] ?? ''} · 경험치 ${상태['경험치'] ?? ''}/${상태['다음레벨'] ?? ''}`, '레벨 1 · 경험치 99/100', { blocker: true });
      const 앞 = await 알림들(game);
      await 처치할때까지(game, 던전화면.임프, 20);
      await verify('"레벨 업! Lv." 알림이 노출된다', await 새알림띠기다리기(game, 앞, '레벨 업', 10), '레벨 업! Lv.2');
    });
  });
});
