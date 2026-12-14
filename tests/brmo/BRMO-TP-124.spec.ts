import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 설정창 } from './pages/settings.page.js';

const 게임패키지 = 'com.maxihan.bossroom';

const 켜면로그인창 = defineCase({
  tcId: 'BRMO-FN-SCREEN-001',
  name: '게임 꺼짐 상태에서 게임 켜기 시 메인 메뉴 장면에 로그인 창이 노출된다',
  platforms: ['android'],
  precondition: ['게임 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 로그인성공장면 = defineCase({
  tcId: 'BRMO-FN-SCREEN-003',
  name: '로그인 화면 로그인 성공 시 로비 장면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 로그인톱니 = defineCase({
  tcId: 'BRMO-FN-SCREEN-016',
  name: '로그인 화면 로그인 화면 톱니바퀴 선택 시 설정 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-124',
  name: '화면 목록 — 로그인 화면에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [켜면로그인창, 로그인성공장면, 로그인톱니],
});

test(procedure, async ({ game, admin, driver, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(켜면로그인창, async () => {
    await test.step('게임 끄기', async () => {
      await driver.terminateApp(게임패키지);
      await verify('게임 꺼짐 상태', await driver.queryAppState(게임패키지), 1, { blocker: true });
    });
    await test.step('게임 켜기', async () => {
      await game.restart();
      const 창 = await 로그인화면.열기(game);
      const 장면 = await verify('메인 메뉴 장면이 노출된다', await 지금장면(game), '로그인');
      const 로그인창 = await verify('로그인 창이 노출된다', await 창.로그인창보이나(), true);
      await verify('메인 메뉴 장면에 로그인 창이 노출된다', 장면 && 로그인창, true);
    });
  });

  await test.case(로그인성공장면, async () => {
    await test.step('로그인 성공', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인화면.열기(game)).시도하기(일반.아이디, 일반.비밀번호);
      await verify('로비 장면으로 이동한다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '로비', 40), '로비');
    });
  });

  await test.case(로그인톱니, async () => {
    await test.step('로그인 화면 톱니바퀴 선택', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await 설정창.열기(game);
      await verify('설정 창이 노출된다', await 설정창.열렸나(game), true);
    });
  });
});
