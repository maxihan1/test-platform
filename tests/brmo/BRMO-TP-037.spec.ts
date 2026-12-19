import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇과던전으로, 봇던전글, 봇쓰러뜨리기, 봇일으키기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 부활이름 = defineCase({
  tcId: 'BRMO-FN-ACT-011',
  name: '던전 쓰러진 두 번째 플레이어 선택 시 [공격] 버튼 이름이 "부활"로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  elements: ['skill:부활'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 부활꺼짐 = defineCase({
  tcId: 'BRMO-FN-ACT-012',
  name: '던전 살아 있는 두 번째 플레이어 선택 시 [부활] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  elements: ['skill:부활'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-037',
  name: '행동 버튼 — 던전에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [부활이름, 부활꺼짐],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(부활이름, async () => {
    await test.step('쓰러진 두 번째 플레이어 선택', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), '던전 · 인원 2명 · 두 번째 플레이어 있음', { blocker: true });
      await verify('두 번째 플레이어가 쓰러져 체력이 0 으로 표시된다', await 봇쓰러뜨리기(admin, 둘째.아이디), '0', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.동료초상화누르기();
      await verify('[공격] 버튼 이름이 "부활"로 표시된다', await 던전.행동단추글(0), '부활');
    });
  });

  await test.case(부활꺼짐, async () => {
    await test.step('살아 있는 두 번째 플레이어 선택', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), '던전 · 인원 2명 · 두 번째 플레이어 있음', { blocker: true });
      await verify('두 번째 플레이어가 살아 있어 체력이 0 이 아니게 표시된다', (await 봇일으키기(admin, 둘째.아이디)) !== '0', true, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.동료초상화누르기();
      await verify('[부활] 버튼이 비활성화된다', await 던전.행동단추켜짐(0), false);
    });
  });
});
