import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 봇시키기, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM쓰러지기 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 쓰러진채물약 = defineCase({
  tcId: 'BRMO-FN-POTION-009',
  name: '던전에서 쓰러진 채 [물약] 버튼 선택 시 쓰러진 상태 안내로 "던전에서 살아 있을 때만 쓸 수 있습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 · 일반 회원 쓰러짐 상태'],
  techniques: ['동등 분할'],
  elements: ['item:체력 물약', 'state:생존=쓰러짐'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-064',
  name: '체력 물약 — 던전에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [쓰러진채물약],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(쓰러진채물약, async () => {
    await test.step('쓰러진 채 [물약] 버튼 선택', async () => {
      const 봇 = await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 봇, 'seat:2');
      await 봇시키기(admin, 봇, 'ready');
      await 던전들어가기(game, 0);
      await GM쓰러지기(game);
      const 던전 = await 던전화면.열기(game);
      const 접속 = await 접속읽기(admin);
      const 봇던전 = await verify('두 번째 플레이어 봇이 던전에 표시된다', 접속.scene === 'BossRoom' && 접속.bots.includes(봇), true, { blocker: true });
      const 쓰러짐 = await verify('일반 회원 체력이 0 으로 표시된다', await 던전.내체력막대값(), 0, { blocker: true });
      await verify('두 번째 플레이어 봇 던전 진입 · 일반 회원 쓰러짐 상태', 봇던전 && 쓰러짐, true, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 던전.물약누르기();
      await verify('쓰러진 상태 안내로 "던전에서 살아 있을 때만 쓸 수 있습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '살아 있을'), '던전에서 살아 있을 때만 쓸 수 있습니다');
    });
  });
});
