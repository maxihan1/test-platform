import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇기록 } from './helpers/game-state.helper.js';
import { 봇과파티, 봇새줄, 봇켜두기, 친구파티새로열기 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 파티채널로보냄 = defineCase({
  tcId: 'BRMO-FN-CHAT-028',
  name: '로비 [파티] 탭에서 "QA 파티" 보내기 시 봇 기록에 파티 채널 "QA 파티" 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-084',
  name: '채팅 — 로비에서 다른 플레이어와 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [파티채널로보냄],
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

  await test.case(파티채널로보냄, async () => {
    await test.step('[파티] 탭에서 "QA 파티" 보내기', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '봇');
      const 창 = await 친구파티새로열기(game);
      await verify('두 번째 플레이어와 파티 상태', (await 창.파티원줄찾기(둘째.아이디))?.글 ?? null, 둘째.아이디, { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('파티');
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 채팅.보내기('QA 파티');
      const 새줄 = await 봇새줄(admin, 둘째.아이디, 앞수, 'chat', 10, (줄) => String(줄.data['Text']).includes('QA 파티'));
      await verify('봇 기록에 파티 채널 "QA 파티" 가 표시된다', 새줄.map((줄) => `${String(줄.data['Channel'])} · ${String(줄.data['Text'])}`).join(' / ') || null, '파티 · QA 파티');
    });
  });
});
