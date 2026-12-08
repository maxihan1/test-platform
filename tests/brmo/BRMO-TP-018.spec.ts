import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 점검설정 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 장면, 장면기다리기 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 점검안내 = '[QA] 점검 안내';

const 점검막힘 = defineCase({
  tcId: 'BRMO-FN-LOGIN-015',
  name: '점검 켬 · 허용 계정 아님 상태에서 일반 회원으로 로그인 시 로비로 넘어가지 않고 [서버 점검 중] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['점검 켬 · 허용 계정 아님 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 점검문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-027',
  name: '점검 켬 · 안내 문구 "[QA] 점검 안내" 상태에서 일반 회원으로 접속 시도 시 [서버 점검 중] 창에 "[QA] 점검 안내" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['점검 켬 · 안내 문구 "[QA] 점검 안내" 상태'],
  params: null,
  expected: null,
});

const 종료예정 = defineCase({
  tcId: 'BRMO-FN-LOGIN-028',
  name: '끝나는 시각 있는 점검 중 일반 회원으로 접속 시도 시 [서버 점검 중] 창에 "종료 예정:" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['점검 켬 · 끝나는 시각 있음 상태'],
  params: null,
  expected: null,
});

const 허용계정 = defineCase({
  tcId: 'BRMO-FN-MAINT-005',
  name: '점검 켬 상태에서 일반 회원을 허용 계정에 넣은 뒤 로그인 시 [로비] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['점검 켬 · 일반 회원 허용 계정 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-018',
  name: '운영툴로 점검을 켠 채 로그인해 점검 띠와 점검 안내를 보고, 허용 계정은 들어가는지 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [점검막힘, 점검문구, 종료예정, 허용계정],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 로그인화면(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 접속시도 = async (): Promise<boolean> => {
    await 화면.아이디넣기(아이디);
    await 화면.비밀번호넣기(비밀번호);
    await 화면.게임시작누르기();
    return 화면.안내창.뜰때까지(20_000).then(
      () => true,
      () => false,
    );
  };

  await test.cleanup('점검 끄기 · 떠 있는 접속 안내 창 닫기', async () => {
    await 점검설정(admin, false);
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입 후 점검 켜기', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
    await 점검설정(admin, true, 점검안내);
  });

  await test.case(점검막힘, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 안넘어감 = await verify('로비로 넘어가지 않는다', await 장면(game), 'MainMenu');
      const 창 = await verify('[서버 점검 중] 창 제목이 노출된다', 떴다 ? await 화면.안내창.제목() : '', '서버 점검 중');
      await verify('로비로 넘어가지 않고 [서버 점검 중] 안내 창이 노출된다', 안넘어감 && 창, true);
    });
  });

  await test.case(점검문구, async () => {
    await test.step('일반 회원으로 접속 시도', async () => {
      await 안내창닫기(game);
      await 점검설정(admin, true, 점검안내);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify('[서버 점검 중] 창에 "[QA] 점검 안내" 문구가 노출된다', 본문.includes(점검안내), true);
    });
  });

  await test.case(종료예정, async () => {
    await test.step('끝나는 시각 있는 점검 중 일반 회원으로 접속 시도', async () => {
      await 안내창닫기(game);
      await 점검설정(admin, true, 점검안내, [], new Date(Date.now() + 3_600_000).toISOString());
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      const 떴다 = await 접속시도();
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify(
        '[서버 점검 중] 창에 "종료 예정:" 줄이 노출된다',
        본문.split('\n').some((줄) => 줄.startsWith('종료 예정:')),
        true,
      );
    });
  });

  await test.case(허용계정, async () => {
    await test.step('일반 회원을 허용 계정에 넣은 뒤 로그인', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 점검설정(admin, true, 점검안내, ['일반 회원']);
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 간곳 = await 장면기다리기(game, ['CharSelect', 'BossRoom'], 40_000).catch(() => '모름');
      await verify('[로비] 화면으로 이동한다', 간곳, 'CharSelect');
    });
  });
});
