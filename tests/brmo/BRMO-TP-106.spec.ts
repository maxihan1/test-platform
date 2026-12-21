import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 접속읽기, 제재걸기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로 } from './helpers/play.helper.js';
import { 안내창 } from './pages/popup.page.js';

const 제재케이스 = defineCase({
  tcId: 'BRMO-FN-SANCT-001',
  name: '두 번째 플레이어로 로비 접속 상태에서 접속 중 두 번째 플레이어 정지 시 30초 안에 "이용 정지 계정" 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어로 로비 접속 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-106',
  name: '두 번째 플레이어로 로비 접속 상태에서 접속 중 두 번째 플레이어 정지',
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
    await test.step('접속 중 두 번째 플레이어 정지', async () => {
      const 시작 = Date.now();
      await 제재걸기(admin, 둘째.아이디, 'SUSPEND');
      const 안내 = await 안내창.뜰때까지(game, 45);
      const 걸린초 = (Date.now() - 시작) / 1000;
      const 제목 = await verify('"이용 정지 계정" 창이 노출된다', await 안내.제목(), '이용 정지 계정');
      const 때 = await verify('30초 안에 창이 노출된다', 걸린초 <= 30, true);
      await verify('30초 안에 "이용 정지 계정" 창이 노출된다', 제목 && 때, true);
    });
  });
});
