import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 캐릭터수 } from './helpers/entry.helper.js';
import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';

const 새계정케이스 = defineCase({
  tcId: 'BRMO-FN-CHAR-002',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 처음 로그인 시 상단 바 이름이 로그인 아이디로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(켜진 오브젝트 중에 /Showcase HUD/PlayerBar/Label[0]/Text 이 없습니다)',
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: z.object({
    newId: z.string().describe('새 계정 아이디').optional().meta({ secret: true, account: '새 계정' }),
    newPassword: z.string().describe('새 계정 비밀번호').optional().meta({ secret: true, account: '새 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-022',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 처음 로그인',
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
    await test.step('새 계정으로 처음 로그인', async () => {
      await 로그인(game, 새.아이디, 새.비밀번호);
      await verify('상단 바 이름이 로그인 아이디로 표시된다', (await new HUD상단바(game).레벨이름글()).replace(/^Lv\.\d+\s*/, ''), 새.아이디);
    });
  });
});
