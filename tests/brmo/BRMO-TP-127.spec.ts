import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇시키기, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 초대창 } from './components/hud-window.component.js';

const 던전친구신청 = defineCase({
  tcId: 'BRMO-FN-SCREEN-012',
  name: '던전 단독 진입 · 두 번째 플레이어 봇 접속 상태에서 던전에서 봇 친구 신청 받기 시 던전에 "친구 신청" 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-127',
  name: '화면 목록 — 던전에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [던전친구신청],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다(친구 · 방)', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(던전친구신청, async () => {
    await test.step('혼자 던전 진입 후 두 번째 플레이어 봇 켜기', async () => {
      await 던전들어가기(game);
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      const 상태 = await 접속읽기(admin);
      await verify('던전 단독 진입 · 두 번째 플레이어 봇 접속 상태', (await 지금장면(game)) === '던전' && 상태.bots.includes(둘째.아이디), true, { blocker: true });
    });
    await test.step('던전에서 봇 친구 신청 받기', async () => {
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      const 창 = await 초대창.뜰때까지(game, '친구 신청');
      await verify('던전에 "친구 신청" 창이 노출된다', await 창.제목(), '친구 신청');
      await 창.거절();
    });
  });
});
