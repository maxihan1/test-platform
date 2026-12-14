import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 접속읽기, 제재걸기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로 } from './helpers/play.helper.js';
import { 안내창 } from './pages/popup.page.js';

const 제재케이스 = defineCase({
  tcId: 'BRMO-FN-SANCT-002',
  name: '두 번째 플레이어로 로비 접속 상태에서 사유를 적어 정지한 뒤 안내 창 읽기 시 "이용 정지 계정" 창에 "사유: QA" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어로 로비 접속 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-107',
  name: '두 번째 플레이어로 로비 접속 상태에서 사유를 적어 정지한 뒤 안내 창 읽기',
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

  await test.case(제재케이스, async () => {
    await test.step('두 번째 플레이어로 로비 진입', async () => {
      await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어로 로비 접속 상태', (await 접속읽기(admin)).players.some((p) => p.user === 둘째.아이디 && !p.bot), true, { blocker: true });
    });
    await test.step('사유를 적어 정지한 뒤 안내 창 읽기', async () => {
      await 제재걸기(admin, 둘째.아이디, 'SUSPEND', 'QA');
      const 안내 = await 안내창.뜰때까지(game, 45);
      await verify('"이용 정지 계정" 창에 "사유: QA" 줄이 노출된다', (await 안내.본문줄들()).find((줄) => 줄.startsWith('사유')) ?? null, '사유: QA');
    });
  });
});
