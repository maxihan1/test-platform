import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 피해숫자 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-001',
  name: '던전 임프 선택 후 [공격] 버튼 선택 시 임프 머리 위로 피해 숫자가 노출된다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 숫자사라짐 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-002',
  name: '던전 공격 직후 피해 숫자가 사라질 때까지 지켜보기 시 피해 숫자가 0.9초 뒤 노출되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 사라지기까지 0.9초 안팎이 걸린다 · 화면 false)',
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-047',
  name: '피해 숫자 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [피해숫자, 숫자사라짐],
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

  await test.case(피해숫자, async () => {
    await test.step('임프 선택 후 [공격] 버튼 선택', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 숫자 = await (await 던전화면.열기(game)).대상공격하고피해숫자(던전화면.임프, 10);
      await verify('임프 머리 위로 피해 숫자가 노출된다', 숫자 !== null, true);
    });
  });

  await test.case(숫자사라짐, async () => {
    await test.step('공격 직후 피해 숫자가 사라질 때까지 지켜보기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 숫자 = await 던전.대상공격하고피해숫자(던전화면.임프, 10);
      const 뜬때 = Date.now();
      const 사라졌나 = 숫자 === null ? false : await 던전.사라질때까지(숫자.주소, 3).then(() => true, () => false);
      const 걸린초 = (Date.now() - 뜬때) / 1000;
      const 사라짐 = await verify('피해 숫자가 사라진다', 사라졌나, true);
      const 때 = await verify('사라지기까지 0.9초 안팎이 걸린다', Math.abs(걸린초 - 0.9) <= 0.18, true);
      await verify('피해 숫자가 0.9초 뒤 노출되지 않는다', 사라짐 && 때, true);
    });
  });
});
