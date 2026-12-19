import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가방에든개수 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기, 캐릭터읽기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로, 메인메뉴로 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 새계정케이스 = defineCase({
  tcId: 'BRMO-FN-CHAR-008',
  name: '새 계정 시작 지급 받은 상태에서 물약 1개 판매 후 다시 로그인 시 가방에 "체력 물약" 2개가 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 시작 지급 받은 상태'],
  params: z.object({
    newId: z.string().describe('새 계정 아이디').optional().meta({ secret: true, account: '새 계정' }),
    newPassword: z.string().describe('새 계정 비밀번호').optional().meta({ secret: true, account: '새 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-028',
  name: '새 계정 시작 지급 받은 상태에서 물약 1개 판매 후 다시 로그인',
  platforms: ['android'],
  precondition: [],
  cases: [새계정케이스],
});

test(procedure, async ({ game, admin, params }) => {
  const 새 = 계정꺼내기(params.newId, params.newPassword, '새 계정');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 새 계정 캐릭터를 지운다', async () => {
    await 기준으로되돌리기(admin, []);
    await 계정되돌리기(admin, 새.아이디, 새.비밀번호, 'new');
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(새계정케이스, async () => {
    await test.step('새 계정으로 처음 로그인해 시작 지급 받기', async () => {
      await 계정되돌리기(admin, 새.아이디, 새.비밀번호, 'new');
      await 로그인(game, 새.아이디, 새.비밀번호);
      const 물약 = await 바뀔때까지읽기(async () => (await 캐릭터읽기(admin, 새.아이디)).가방['체력 물약'] ?? 0, (수) => 수 === 3, 20);
      await verify('새 계정 시작 지급 받은 상태', 물약, 3, { blocker: true });
    });
    await test.step('물약 1개 판매 후 다시 로그인', async () => {
      const 가방 = await 가방창.열기(game);
      await 가방.판매('체력 물약');
      await 가방.닫기();
      await 메인메뉴로(game);
      await 로그인(game, 새.아이디, 새.비밀번호);
      await verify('가방에 "체력 물약" 2개가 표시된다', await 가방에든개수(game, '체력 물약'), 2);
    });
  });
});
