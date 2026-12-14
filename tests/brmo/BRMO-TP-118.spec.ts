import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 큰알림이머문초 } from './helpers/entry.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM순간이동 } from './helpers/gm.helper.js';
import { GM보낸시각 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';

const 큰알림사라짐 = defineCase({
  tcId: 'BRMO-FN-WIN-014',
  name: '보스 방 단독 진입 상태에서 보스 처치 후 큰 알림 지켜보기 시 큰 알림이 2.2초 뒤 노출되지 않는다',
  platforms: ['android'],
  precondition: ['보스 방 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    허용오차초: z.number().min(0).describe('큰 알림 노출 시간 허용 오차(초) — test-design 허용 오차').default(0.3),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-118',
  name: '화면 공통 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [큰알림사라짐],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(방을 로비로)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(큰알림사라짐, async ({ params: 칸 }) => {
    await test.step('혼자 던전 진입 후 채팅 칸 "/gm tp boss" 로 보스 방 이동', async () => {
      await 던전들어가기(game);
      await GM순간이동(game, 'boss');
      await verify('던전 화면이 노출된다', await 지금장면(game), '던전', { blocker: true });
      const 상태 = await 접속읽기(admin);
      await verify('보스 방 단독 진입 상태', 상태.scene === 'BossRoom' && 상태.players.length === 1, true, { blocker: true });
    });
    await test.step('보스 처치 후 큰 알림 지켜보기', async () => {
      await GM보낸시각(game, '/gm killboss');
      const 초 = await 큰알림이머문초(game, 10);
      await verify('큰 알림이 2.2초 뒤 노출되지 않는다', 초 <= 2.2 + 칸.허용오차초, true);
    });
  });
});
