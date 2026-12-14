import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { UTC분글, 하루뒤정각분 } from './helpers/entry.helper.js';
import { 계정꺼내기, 계정번호, 기준으로되돌리기, 제재걸기 } from './helpers/game-state.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 안내창 } from './pages/popup.page.js';
import { 로그인화면으로 } from './helpers/play.helper.js';

const 정지로그인 = defineCase({
  tcId: 'BRMO-FN-LOGIN-026',
  name: '두 번째 플레이어 기간 정지 상태에서 끝 시각이 있는 정지 계정으로 로그인 시 안내 창에 "종료 예정: " 줄이 UTC 시각으로 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 기간 정지 상태'],
  params: z.object({
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-017',
  name: '두 번째 플레이어 기간 정지 상태에서 끝 시각이 있는 정지 계정으로 로그인',
  platforms: ['android'],
  precondition: [],
  cases: [정지로그인],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어 제재를 풀어 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(정지로그인, async () => {
    const 끝시각 = 하루뒤정각분();
    await test.step('운영툴로 끝 시각을 넣어 두 번째 플레이어 정지', async () => {
      await 제재걸기(admin, 둘째.아이디, 'SUSPEND', 'QA', 끝시각.toISOString());
      await verify('두 번째 플레이어 기간 정지 상태', (await 계정번호(admin, 둘째.아이디)).suspended, true, { blocker: true });
    });
    await test.step('끝 시각이 있는 정지 계정으로 로그인', async () => {
      await (await 로그인화면.열기(game)).시도하기(둘째.아이디, 둘째.비밀번호);
      const 줄들 = await (await 안내창.뜰때까지(game)).본문줄들();
      await verify('안내 창에 "종료 예정: " 줄이 UTC 시각으로 노출된다', 줄들.find((줄) => 줄.startsWith('종료 예정')) ?? null, `종료 예정: ${UTC분글(끝시각)}`);
    });
  });
});
