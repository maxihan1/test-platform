import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇과던전으로, 봇던전글 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 동료고른표시 = defineCase({
  tcId: 'BRMO-FN-DHUD-004',
  name: '던전 파티 초상화 선택 시 <두 번째 플레이어> 발밑에 고른 표시가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-134',
  name: '던전 HUD — 던전에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [동료고른표시],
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

  await test.case(동료고른표시, async () => {
    await test.step('파티 초상화 선택', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), '던전 · 인원 2명 · 두 번째 플레이어 있음', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.동료초상화누르기();
      await verify('<두 번째 플레이어> 발밑에 고른 표시가 노출된다', await 던전.고른표시뜰때까지(await 던전.동료캐릭터주소(), 5), true);
    });
  });
});
