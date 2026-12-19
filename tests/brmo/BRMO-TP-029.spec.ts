import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기, 캐릭터읽기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로, 메인메뉴로 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';

const 새계정케이스 = defineCase({
  tcId: 'BRMO-FN-CHAR-009',
  name: '새 계정 레벨 31 저장 상태에서 레벨 31 로 저장된 캐릭터로 로그인 시 상단 바 레벨이 30 으로 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 레벨 31 저장 상태'],
  params: z.object({
    newId: z.string().describe('새 계정 아이디').optional().meta({ secret: true, account: '새 계정' }),
    newPassword: z.string().describe('새 계정 비밀번호').optional().meta({ secret: true, account: '새 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-029',
  name: '새 계정 레벨 31 저장 상태에서 레벨 31 로 저장된 캐릭터로 로그인',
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
    await test.step('새 계정 캐릭터 레벨을 31 로 저장', async () => {
      await 계정되돌리기(admin, 새.아이디, 새.비밀번호, 'new');
      await 로그인(game, 새.아이디, 새.비밀번호);
      await 메인메뉴로(game);
      await 계정되돌리기(admin, 새.아이디, 새.비밀번호, 'raw', { level: 31, charName: 새.아이디 });
      await verify('새 계정 레벨 31 저장 상태', (await 캐릭터읽기(admin, 새.아이디)).level, 31, { blocker: true });
    });
    await test.step('레벨 31 로 저장된 캐릭터로 로그인', async () => {
      await 로그인(game, 새.아이디, 새.비밀번호);
      await verify('상단 바 레벨이 30 으로 표시된다', await new HUD상단바(game).레벨(), 30);
    });
  });
});
