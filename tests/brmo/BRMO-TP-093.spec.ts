import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 가장밝은탭, 친구파티새로열기 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 내이름초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-027',
  name: '로비 내 이름으로 파티 초대 시 "자신은 초대할 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 처음전체탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-026',
  name: '로비 채팅 창 처음 열기 시 [전체] 탭이 골라져 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-093',
  name: '파티 · 채팅 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [내이름초대, 처음전체탭],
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

  await test.case(내이름초대, async () => {
    await test.step('내 이름으로 파티 초대', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(일반.아이디);
      await verify('"자신은 초대할 수 없습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '자신은 초대할 수 없습니다'), '자신은 초대할 수 없습니다');
    });
  });

  await test.case(처음전체탭, async () => {
    await test.step('채팅 창 처음 열기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 채팅 = await 채팅창.열기(game);
      await verify('[전체] 탭이 골라져 표시된다', await 가장밝은탭(채팅), '전체');
    });
  });
});
