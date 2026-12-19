import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';

const 경험치글 = defineCase({
  tcId: 'BRMO-FN-HUD-006',
  name: '레벨 1 · 경험치 0 상태에서 상단 바 경험치 글 읽기 시 상단 바 아래에 경험치 "0/100" 이 표시된다',
  platforms: ['android'],
  precondition: ['레벨 1 · 경험치 0 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 상단바구성 = defineCase({
  tcId: 'BRMO-FN-HUD-014',
  name: '로비 화면 상단 바 구성 읽기 시 상단 바에 레벨 · 이름 · 골드 · 경험치가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-130',
  name: '공통 HUD — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [경험치글, 상단바구성],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 상단바 = new HUD상단바(game);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(레벨 1)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(경험치글, async () => {
    await test.step('채팅 칸 "/gm level 1" 로 레벨 1 · 경험치 0 맞추기', async () => {
      await GM레벨(game, 1);
      const 상태 = await GM상태(game);
      await verify('레벨 1 · 경험치 0 상태', `${상태['레벨'] ?? ''}/${상태['경험치'] ?? ''}`, '1/0', { blocker: true });
    });
    await test.step('상단 바 경험치 글 읽기', async () => {
      await verify('상단 바 아래에 경험치 "0/100" 이 표시된다', await 상단바.경험치글(), '0/100');
    });
  });

  await test.case(상단바구성, async () => {
    await test.step('상단 바 구성 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 레벨이름 = await 상단바.레벨이름글();
      const 레벨 = await verify('상단 바에 레벨이 노출된다', /Lv\.\d+/.test(레벨이름), true);
      const 이름 = await verify('상단 바에 이름이 노출된다', 레벨이름.replace(/^Lv\.\d+\s*/, ''), 일반.아이디);
      const 골드 = await verify('상단 바에 골드가 노출된다', /\d+\s*G/.test(await 상단바.골드글()), true);
      const 경험치 = await verify('상단 바에 경험치가 노출된다', /\d+\/\d+/.test(await 상단바.경험치글()), true);
      await verify('상단 바에 레벨 · 이름 · 골드 · 경험치가 노출된다', 레벨 && 이름 && 골드 && 경험치, true);
    });
  });
});
