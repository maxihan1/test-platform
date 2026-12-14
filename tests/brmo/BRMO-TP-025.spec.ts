import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 캐릭터수 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로 } from './helpers/play.helper.js';

const 새계정케이스 = defineCase({
  tcId: 'BRMO-FN-CHAR-005',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 처음 로그인 후 서버 캐릭터 읽기 시 서버에 새 계정 캐릭터가 1개 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: z.object({
    newId: z.string().describe('새 계정 아이디').optional().meta({ secret: true, account: '새 계정' }),
    newPassword: z.string().describe('새 계정 비밀번호').optional().meta({ secret: true, account: '새 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-025',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 처음 로그인 후 서버 캐릭터 읽기',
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
    await test.step('새 계정 캐릭터 지우기', async () => {
      await 계정되돌리기(admin, 새.아이디, 새.비밀번호, 'new');
      await verify('새 계정 캐릭터 없음 상태', await 캐릭터수(admin, 새.아이디), 0, { blocker: true });
    });
    await test.step('새 계정으로 처음 로그인 후 서버 캐릭터 읽기', async () => {
      await 로그인(game, 새.아이디, 새.비밀번호);
      await verify('서버에 새 계정 캐릭터가 1개 표시된다', await 바뀔때까지읽기(async () => 캐릭터수(admin, 새.아이디), (수) => 수 > 0, 20), 1);
    });
  });
});
