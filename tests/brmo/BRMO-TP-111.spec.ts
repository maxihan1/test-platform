import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { UTC분글, 하루뒤정각분 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 계정번호, 기준으로되돌리기, 제재걸기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로 } from './helpers/play.helper.js';
import { HUD알림 } from './components/hud-window.component.js';
import { 채팅창 } from './pages/chat.page.js';

const 제재케이스 = defineCase({
  tcId: 'BRMO-FN-SANCT-006',
  name: '두 번째 플레이어 끝 시각 있는 채팅 금지 상태에서 기간 채팅 금지 계정으로 채팅 보낸 뒤 알림 읽기 시 기간이 "(UTC) 까지" 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 끝 시각 있는 채팅 금지 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    보낼글: z.string().min(1).describe('보낼 채팅 글').default('QA TP111 채팅'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-111',
  name: '두 번째 플레이어 끝 시각 있는 채팅 금지 상태에서 기간 채팅 금지 계정으로 채팅 보낸 뒤 알림 읽기',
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
    const 끝시각 = 하루뒤정각분();
    await test.step('운영툴로 끝 시각을 넣어 두 번째 플레이어 채팅 금지 후 로비 진입', async () => {
      await 제재걸기(admin, 둘째.아이디, 'CHAT_MUTE', 'QA', 끝시각.toISOString());
      await verify('두 번째 플레이어 끝 시각 있는 채팅 금지 상태', (await 계정번호(admin, 둘째.아이디)).chatMuted, true, { blocker: true });
      await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    });
    await test.step('기간 채팅 금지 계정으로 채팅 보낸 뒤 알림 읽기', async () => {
      const 채팅 = await 채팅창.열기(game);
      await 채팅.보내기(칸.보낼글);
      const 알림들 = await 바뀔때까지읽기(async () => new HUD알림(game).알림글들(), (들) => 들.some((글) => 글.includes('채팅이 금지')), 10);
      await verify('기간이 "(UTC) 까지" 로 표시된다', 알림들.find((글) => 글.includes('채팅이 금지')) ?? null, `채팅이 금지된 계정입니다 · ${UTC분글(끝시각)} 까지 · 사유: QA`);
    });
  });
});
