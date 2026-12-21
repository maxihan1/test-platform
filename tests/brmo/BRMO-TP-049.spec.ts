import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 상단바글바뀔때까지, 캐릭터있나 } from './helpers/dungeon.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';
import { 계정꺼내기, 계정되돌리기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로, 지금장면 } from './helpers/play.helper.js';

const 처음레벨 = defineCase({
  tcId: 'BRMO-FN-LEVEL-001',
  name: '로그인 화면 새 계정으로 처음 로그인 시 상단 바 레벨이 1 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(켜진 오브젝트 중에 /Showcase HUD/PlayerBar/Label[0]/Text 이 없습니다)',
  precondition: ['새 계정 캐릭터 없음 상태'],
  elements: ['level:1'],
  params: z.object({
    loginId: z.string().describe('새 계정 아이디').optional().meta({ secret: true, account: '새 계정' }),
    loginPassword: z.string().describe('새 계정 비밀번호').optional().meta({ secret: true, account: '새 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-049',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 처음 로그인',
  platforms: ['android'],
  precondition: ['새 계정 로그아웃 상태'],
  cases: [처음레벨],
});

test(procedure, async ({ game, admin, params }) => {
  const 새 = 계정꺼내기(params.loginId, params.loginPassword, '새 계정');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 새 계정을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [새]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
    await verify('새 계정 로그아웃 상태', await 지금장면(game), '로그인', { blocker: true });
  });

  await test.case(처음레벨, async () => {
    await test.step('새 계정으로 처음 로그인', async () => {
      await 계정되돌리기(admin, 새.아이디, 새.비밀번호, 'new');
      await verify('새 계정 캐릭터 없음 상태', await 캐릭터있나(admin, 새.아이디), false, { blocker: true });
      await 로그인(game, 새.아이디, 새.비밀번호);
      await 상단바글바뀔때까지(game, '', 15);
      await verify('상단 바 레벨이 1 로 표시된다', await new HUD상단바(game).레벨(), 1);
    });
  });
});
