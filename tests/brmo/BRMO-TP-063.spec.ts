import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 가방개수맞추기 } from './helpers/items.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 로비사용오류 = defineCase({
  tcId: 'BRMO-FN-POTION-008',
  name: '로비 가방 "체력 물약" 줄 [사용] 버튼 선택 시 "던전에서 살아 있을 때만 쓸 수 있습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['동등 분할'],
  elements: ['item:체력 물약'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 로비사용수 = defineCase({
  tcId: 'BRMO-FN-POTION-011',
  name: '로비에서 "체력 물약" [사용] 버튼 선택 후 물약 수 읽기 시 "체력 물약" 수가 사용 전 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['동등 분할'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-063',
  name: '체력 물약 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [로비사용오류, 로비사용수],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 알림 = new HUD알림(game);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(로비사용오류, async () => {
    await test.step('로비 가방 "체력 물약" 줄 [사용] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 가방.사용('체력 물약');
      await verify('"던전에서 살아 있을 때만 쓸 수 있습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '살아 있을'), '던전에서 살아 있을 때만 쓸 수 있습니다');
    });
  });

  await test.case(로비사용수, async () => {
    await test.step('로비에서 "체력 물약" [사용] 버튼 선택 후 물약 수 읽기', async () => {
      await GM골드(game, 1000);
      await verify('가방에 "체력 물약"이 3개 표시된다', await 가방개수맞추기(game, '체력 물약', 3), 3, { blocker: true });
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 가방.사용('체력 물약');
      await 새알림기다리기(game, 앞알림, '살아 있을');
      await verify('"체력 물약" 수가 사용 전 그대로 표시된다', (await 가방.줄글('체력 물약')).개수, 3);
    });
  });
});
