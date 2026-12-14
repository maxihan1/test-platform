import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 될때까지채팅보내기 } from './helpers/entry.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속읽기, 제재걸기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로 } from './helpers/play.helper.js';
import { HUD알림 } from './components/hud-window.component.js';

const 제재케이스 = defineCase({
  tcId: 'BRMO-FN-SANCT-008',
  name: '두 번째 플레이어로 로비 접속 상태에서 채팅 금지를 건 뒤 20초 지나 채팅 보내기 시 채팅 금지 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어로 로비 접속 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    보낼글: z.string().min(1).describe('보낼 채팅 글').default('QA TP113 채팅'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-113',
  name: '두 번째 플레이어로 로비 접속 상태에서 채팅 금지를 건 뒤 20초 지나 채팅 보내기',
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
    await test.step('두 번째 플레이어로 로비 진입', async () => {
      await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어로 로비 접속 상태', (await 접속읽기(admin)).players.some((p) => p.user === 둘째.아이디 && !p.bot), true, { blocker: true });
    });
    await test.step('채팅 금지를 건 뒤 20초 지나 채팅 보내기', async () => {
      const 시작 = Date.now();
      await 제재걸기(admin, 둘째.아이디, 'CHAT_MUTE');
      const 알림 = await 될때까지채팅보내기(game, 칸.보낼글, async () => (await new HUD알림(game).알림글들()).find((글) => 글.includes('채팅이 금지')) ?? null, 30);
      const 걸린초 = (Date.now() - 시작) / 1000;
      const 오류 = await verify('채팅 금지 오류 알림 글이 노출된다', 알림.includes('채팅이 금지'), true);
      const 때 = await verify('채팅 금지가 건 뒤 20초 안에 반영된다', 걸린초 <= 20, true);
      await verify('채팅 금지 오류 알림이 노출된다', 오류 && 때, true);
    });
  });
});
