import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 가방개수맞추기, 가방속개수, 장착칸비우기 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 묶음한개 = defineCase({
  tcId: 'BRMO-FN-SELL-001',
  name: '가방 "체력 물약" 줄 [판매 7G] 버튼 선택 시 가방 "체력 물약"이 2개로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 3개 보유 상태'],
  elements: ['item:체력 물약'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 단검판매알림 = defineCase({
  tcId: 'BRMO-FN-SELL-014',
  name: '가방 "녹슨 단검" [판매 20G] 버튼 한 번 선택 시 "녹슨 단검 판매 +20 골드" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 1개 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-071',
  name: '판매 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [묶음한개, 단검판매알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  const 맞추고세기 = async (이름: string, 수: number): Promise<number> => {
    await GM골드(game, 1000);
    await 장착칸비우기(game, ['무기']);
    await 가방개수맞추기(game, 이름, 수);
    return 가방속개수(await GM표(game, 'bag'), 이름);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(묶음한개, async () => {
    await test.step('가방 "체력 물약" 줄 [판매 7G] 버튼 선택', async () => {
      await verify('가방에 "체력 물약" 3개 보유 상태', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = (await 가방.줄글('체력 물약')).개수;
      await 가방.판매('체력 물약');
      await verify('가방 "체력 물약"이 2개로 표시된다', await 바뀔때까지(async () => (await 가방.줄글('체력 물약')).개수, 앞), 2);
    });
  });

  await test.case(단검판매알림, async () => {
    await test.step('가방 "녹슨 단검" [판매 20G] 버튼 한 번 선택', async () => {
      await verify('가방에 "녹슨 단검" 1개 보유 상태', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 가방.판매('녹슨 단검');
      await verify('"녹슨 단검 판매 +20 골드" 알림이 노출된다', await 새알림기다리기(game, 앞알림, '판매'), '녹슨 단검 판매 +20 골드');
    });
  });
});
