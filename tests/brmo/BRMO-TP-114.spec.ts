import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 될때까지채팅보내기 } from './helpers/entry.helper.js';
import { 계정꺼내기, 계정번호, 기준으로되돌리기, 제재걸기, 제재모두풀기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로 } from './helpers/play.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 제재케이스 = defineCase({
  tcId: 'BRMO-FN-SANCT-009',
  name: '두 번째 플레이어 채팅 금지 상태에서 채팅 금지 해제 뒤 20초 지나 채팅 보내기 시 채팅 창에 보낸 글이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 채팅 금지 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    보낼글: z.string().min(1).describe('보낼 채팅 글').default('QA TP114 채팅'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-114',
  name: '두 번째 플레이어 채팅 금지 상태에서 채팅 금지 해제 뒤 20초 지나 채팅 보내기',
  platforms: ['android'],
  precondition: [],
  cases: [제재케이스],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어 제재를 풀어 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(제재케이스, async ({ params: 칸 }) => {
    await test.step('운영툴로 두 번째 플레이어 채팅 금지 후 로비 진입', async () => {
      await 제재걸기(admin, 둘째.아이디, 'CHAT_MUTE');
      await verify('두 번째 플레이어 채팅 금지 상태', (await 계정번호(admin, 둘째.아이디)).chatMuted, true, { blocker: true });
      await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    });
    await test.step('채팅 금지 해제 뒤 20초 지나 채팅 보내기', async () => {
      const 시작 = Date.now();
      await 제재모두풀기(admin, 둘째.아이디);
      const 줄 = await 될때까지채팅보내기(game, 칸.보낼글, async () => (await (await 채팅창.열기(game)).줄들()).find((글) => 글.includes(칸.보낼글)) ?? null, 30);
      const 걸린초 = (Date.now() - 시작) / 1000;
      await verify('채팅 금지 해제가 20초 안에 반영된다', 걸린초 <= 20, true);
      await verify('채팅 창에 보낸 글이 표시된다', 줄, 칸.보낼글);
    });
  });
});
