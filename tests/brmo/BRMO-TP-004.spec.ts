import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 로그인하기, 메인메뉴로, 안내창닫기, 장면기다리기 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 로비이동 = defineCase({
  tcId: 'BRMO-FN-LOGIN-054',
  smoke: true,
  name: '로그인 화면 일반 회원 아이디 · 비밀번호 입력 후 [게임 시작] 선택 시 [로비] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 선택화면없음 = defineCase({
  tcId: 'BRMO-FN-CHAR-001',
  name: '로그인 화면 일반 회원으로 로그인 시 캐릭터 선택 화면 없이 [로비] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 상단바이름 = defineCase({
  tcId: 'BRMO-FN-LOGIN-021',
  name: '로그인 화면 일반 회원으로 로그인 후 로비 대기 시 상단 바에 일반 회원 캐릭터 이름이 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 앞뒤공백 = defineCase({
  tcId: 'BRMO-FN-LOGIN-001',
  name: '로그인 화면 아이디 입력칸에 앞뒤 공백을 붙인 아이디 입력 후 [게임 시작] 선택 시 앞뒤 공백 없이 로그인되어 [로비] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 아이디기억 = defineCase({
  tcId: 'BRMO-FN-LOGIN-005',
  name: '게임 다시 켜기 시 아이디 입력칸에 마지막으로 시도한 아이디가 채워져 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 시도 후 상태'],
  params: null,
  expected: null,
});

const 비밀번호비움 = defineCase({
  tcId: 'BRMO-FN-LOGIN-006',
  name: '게임 다시 켜기 후 로그인 화면 대기 시 비밀번호 입력칸이 비어 있다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 시도 후 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-004',
  name: '아이디 앞뒤에 공백을 넣어 로그인해 로비로 넘어가고, 게임을 다시 켜 아이디 칸을 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [로비이동, 선택화면없음, 상단바이름, 앞뒤공백, 아이디기억, 비밀번호비움],
});

test(procedure, async ({ game, params }) => {
  const 화면 = new 로그인화면(game);
  const hud = new HUD부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('떠 있는 접속 안내 창 닫기 — 바꾼 서버 상태 없음', async () => {
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(로비이동, async () => {
    await test.step('일반 회원 아이디 · 비밀번호 입력 후 [게임 시작] 선택', async () => {
      await 메인메뉴로(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 간곳 = await 장면기다리기(game, ['CharSelect', 'BossRoom'], 40_000).catch(() => '모름');
      await verify('[로비] 화면으로 이동한다', 간곳, 'CharSelect');
    });
  });

  await test.case(선택화면없음, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 메인메뉴로(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 간곳 = await 장면기다리기(game, ['CharSelect', 'BossRoom', 'PostGame'], 40_000).catch(() => '모름');
      await verify('캐릭터 선택 화면 없이 [로비] 화면으로 이동한다', 간곳, 'CharSelect');
    });
  });

  await test.case(상단바이름, async () => {
    await test.step('일반 회원으로 로그인 후 로비 대기', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('로비 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      const 이름 = (await hud.이름줄()).replace(/^Lv\.\d+\s+/, '');
      await verify('상단 바에 일반 회원 캐릭터 이름이 표시된다', 이름, 아이디);
    });
  });

  await test.case(앞뒤공백, async () => {
    await test.step('아이디 입력칸에 앞뒤 공백을 붙인 아이디 입력 후 [게임 시작] 선택', async () => {
      await 메인메뉴로(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.아이디넣기(`  ${아이디}  `);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 간곳 = await 장면기다리기(game, ['CharSelect', 'BossRoom'], 40_000).catch(() => '모름');
      await verify('앞뒤 공백 없이 로그인되어 [로비] 화면으로 이동한다', 간곳, 'CharSelect');
    });
  });

  await test.case(아이디기억, async () => {
    await test.step('게임 다시 켜기', async () => {
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('로비 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      await game.restart();
      await 로그인화면.기다리기(game, 60_000);
      await verify('아이디 입력칸에 마지막으로 시도한 아이디가 채워져 표시된다', await 화면.아이디칸글(), 아이디);
    });
  });

  await test.case(비밀번호비움, async () => {
    await test.step('게임 다시 켜기 후 로그인 화면 대기', async () => {
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('로비 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      await game.restart();
      await 로그인화면.기다리기(game, 60_000);
      const 남은글 = (await 화면.비밀번호칸글()).replace(/​/g, '').trim();
      await verify('비밀번호 입력칸이 비어 있다', 남은글, '');
    });
  });
});
