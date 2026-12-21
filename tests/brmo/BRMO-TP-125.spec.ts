import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 접속끊기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로, 자리고르기, 지금장면 } from './helpers/play.helper.js';
import { HUD창 } from './components/hud-window.component.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 로비화면 } from './pages/lobby.page.js';
import { 안내창 } from './pages/popup.page.js';
import { 상점창 } from './pages/shop.page.js';

const 불러오는중 = defineCase({
  tcId: 'BRMO-FN-SCREEN-015',
  name: '로비 화면 [준비!] 뒤 장면이 바뀌는 동안 화면 읽기 시 "불러오는 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 끊김안내창 = defineCase({
  tcId: 'BRMO-FN-SCREEN-002',
  name: '로비 화면 서버가 일반 회원 접속을 끊기 시 로비 화면에서 접속 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 로비상점 = defineCase({
  tcId: 'BRMO-FN-SCREEN-006',
  name: '로비 화면 로비 메뉴 [상점] 버튼 선택 시 로비에서 상점 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 던전행동막대 = defineCase({
  tcId: 'BRMO-FN-SCREEN-013',
  name: '로비 화면 영웅 자리 선택 후 [준비!] 버튼 선택 시 던전 장면에 던전 HUD 행동 막대가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-125',
  name: '화면 목록 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [불러오는중, 끊김안내창, 로비상점, 던전행동막대],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로비다시 = async (): Promise<void> => {
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(방을 로비로)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(불러오는중, async () => {
    await test.step('[준비!] 뒤 장면이 바뀌는 동안 화면 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 자리고르기(game, 0);
      const 로비 = await 로비화면.열기(game);
      await 로비.준비누르기();
      await verify('"불러오는 중…" 문구가 노출된다', await 로비.불러오는중글(20), '불러오는 중…');
    });
  });

  await test.case(끊김안내창, async () => {
    await test.step('서버가 일반 회원 접속을 끊기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 접속끊기(admin, 일반.아이디);
      await 안내창.뜰때까지(game);
      await verify('로비 화면에서 접속 안내 창이 노출된다', await 안내창.떠있나(game), true);
    });
  });

  await test.case(로비상점, async () => {
    await test.step('로비 메뉴 [상점] 버튼 선택', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('로비에서 상점 창이 노출된다', await new HUD창(game, '상점').열렸나(), true);
      await 상점.닫기();
    });
  });

  await test.case(던전행동막대, async () => {
    await test.step('영웅 자리 선택 후 [준비!] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 자리고르기(game, 0);
      await (await 로비화면.열기(game)).준비누르기();
      const 던전 = await 던전화면.열기(game);
      await verify('던전 장면에 던전 HUD 행동 막대가 노출된다', await 던전.행동단추보이나(0), true);
    });
  });
});
