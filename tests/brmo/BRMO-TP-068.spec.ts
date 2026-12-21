import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 상점창 } from './pages/shop.page.js';

const 던전상점 = defineCase({
  tcId: 'BRMO-FN-SHOP-005',
  name: '던전 메뉴 [상점] 버튼 선택 시 던전에서 상점 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  elements: ['state:장소=던전'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-068',
  name: '상점 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [던전상점],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(던전상점, async () => {
    await test.step('던전 메뉴 [상점] 버튼 선택', async () => {
      await 던전들어가기(game, 0);
      const 장면 = await verify('던전 화면이 표시된다', await 지금장면(game), '던전', { blocker: true });
      const 인원 = await verify('던전 인원이 1명으로 표시된다', (await 접속읽기(admin)).players.length, 1, { blocker: true });
      await verify('던전 단독 진입 상태', 장면 && 인원, true, { blocker: true });
      await 열린창모두닫기(game);
      const 상점 = await 상점창.열기(game);
      await verify('던전에서 상점 창이 노출된다', await 상점.제목(), '상점');
    });
  });
});
