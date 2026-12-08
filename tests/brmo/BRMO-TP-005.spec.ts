import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 방로비로 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 종료확인창 } from './pages/quit.page.js';
import { 설정창 } from './pages/settings.page.js';

const 같은자리 = defineCase({
  tcId: 'BRMO-FN-LOGIN-051',
  name: '로그인 화면 · 로비 · 던전 진입 시 세 화면 모두 같은 오른쪽 위 자리에 [X] 버튼과 소리 설정 톱니바퀴가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 메뉴로확인 = defineCase({
  tcId: 'BRMO-FN-LOGIN-053',
  name: '로비 화면 오른쪽 위 [X] 버튼 선택 시 "Return to Menu?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const HUD사라짐 = defineCase({
  tcId: 'BRMO-FN-HUD-003',
  name: '로비 화면 확인 창에서 메인 메뉴로 돌아가기 선택 시 상단 바 · 메뉴 · 채팅 띠가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · "Return to Menu?" 확인 창'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-005',
  name: '로비와 던전에서 오른쪽 위 [X]를 눌러 확인 창을 보고 메인 메뉴로 돌아간다',
  platforms: ['android'],
  precondition: ['일반 회원 계정'],
  cases: [같은자리, 메뉴로확인, HUD사라짐],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('던전에 들어간 방을 로비로 되돌린다', async () => {
    await 방로비로(admin);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(같은자리, async () => {
    await test.step('로그인 화면 · 로비 · 던전 진입', async () => {
      await 메인메뉴로(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 로그인X = await 종료확인창.X자리(game);
      const 로그인톱니 = await 설정창.톱니자리(game);
      await 로그인하기(game, 아이디, 비밀번호);
      const 로비X = await 종료확인창.X자리(game);
      const 로비톱니 = await 설정창.톱니자리(game);
      await 던전들어가기(game);
      const 던전X = await 종료확인창.X자리(game);
      const 던전톱니 = await 설정창.톱니자리(game);
      const X있음 = await verify('로그인 화면 오른쪽 위에 [X] 버튼이 노출된다', 로그인X !== null, true);
      const 톱니있음 = await verify('로그인 화면 오른쪽 위에 소리 설정 톱니바퀴가 노출된다', 로그인톱니 !== null, true);
      const 로비X같음 = await verify('로비 [X] 버튼이 로그인 화면과 같은 자리에 노출된다', 로비X, 로그인X);
      const 던전X같음 = await verify('던전 [X] 버튼이 로그인 화면과 같은 자리에 노출된다', 던전X, 로그인X);
      const 로비톱니같음 = await verify('로비 톱니바퀴가 로그인 화면과 같은 자리에 노출된다', 로비톱니, 로그인톱니);
      const 던전톱니같음 = await verify('던전 톱니바퀴가 로그인 화면과 같은 자리에 노출된다', 던전톱니, 로그인톱니);
      await verify('세 화면 모두 같은 오른쪽 위 자리에 [X] 버튼과 소리 설정 톱니바퀴가 노출된다', X있음 && 톱니있음 && 로비X같음 && 던전X같음 && 로비톱니같음 && 던전톱니같음, true);
    });
  });

  await test.case(메뉴로확인, async () => {
    await test.step('오른쪽 위 [X] 버튼 선택', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 창 = await 종료확인창.열기(game);
      await verify('"Return to Menu?" 확인 창이 노출된다', await 창.묻는글(), 'Return to Menu?');
      await 창.취소();
    });
  });

  await test.case(HUD사라짐, async () => {
    await test.step('확인 창에서 메인 메뉴로 돌아가기 선택', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      const 창 = await 종료확인창.열기(game);
      await verify('로비 화면에 "Return to Menu?" 확인 창이 노출된다', await 종료확인창.떴나(game), true, { blocker: true });
      await 창.메인메뉴로돌아가기();
      const 상단바 = await verify('상단 바가 노출되지 않는다', await hud.떴나(), false);
      const 메뉴 = await verify('메뉴가 노출되지 않는다', (await game.find(HUD부품.메뉴줄)) === null, true);
      const 채팅띠 = await verify('채팅 띠가 노출되지 않는다', (await game.find(HUD부품.채팅띠)) === null, true);
      await verify('상단 바 · 메뉴 · 채팅 띠가 노출되지 않는다', 상단바 && 메뉴 && 채팅띠, true);
    });
  });
});
