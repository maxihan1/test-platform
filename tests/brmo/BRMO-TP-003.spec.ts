import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 로비제목 = defineCase({
  tcId: 'BRMO-FN-LOBBY-002',
  name: '로그인 화면 일반 회원으로 로그인 시 로비 왼쪽 위에 "영웅을 선택하세요!" 제목이 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-003',
  name: '로비 — 로그인 화면에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [로비제목],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(로비제목, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      const 로비 = await 로비화면.열기(game);
      await verify('로비 왼쪽 위에 "영웅을 선택하세요!" 제목이 노출된다', await 로비.제목(), '영웅을 선택하세요!');
    });
  });
});
