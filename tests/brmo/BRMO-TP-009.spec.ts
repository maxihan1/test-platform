import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안내창부품 } from './components/popup.component.js';
import { 접속끊기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 안내창닫기, 장면 } from './helpers/scene.helper.js';

const 종료안내 = defineCase({
  tcId: 'BRMO-FN-LOGIN-034',
  name: '로비 화면 시험 주소로 내 접속 끊기(서버 종료) 시 [연결 끊김] 창에 "서버가 게임을 종료했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 가운데안내 = defineCase({
  tcId: 'BRMO-FN-SCREEN-002',
  name: '로비 화면 시험 주소로 내 접속 끊기 시 접속 안내 창이 화면 가운데에 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-009',
  name: '로비에 있다가 서버가 게임을 닫아 연결 끊김 안내를 보고 로그인 화면으로 돌아간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [종료안내, 가운데안내],
});

test(procedure, async ({ game, admin, params }) => {
  const 안내창 = new 안내창부품(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('떠 있는 접속 안내 창 닫기 — 접속 끊기는 서버를 내리지 않는다', async () => {
    await 안내창닫기(game);
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(종료안내, async () => {
    await test.step('시험 주소로 내 접속 끊기(서버 종료)', async () => {
      await 안내창닫기(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 접속끊기(admin, '일반 회원');
      const 떴다 = await 안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      const 본문 = 떴다 ? await 안내창.본문() : '';
      await verify('[연결 끊김] 창에 "서버가 게임을 종료했습니다" 문구가 노출된다', 본문.includes('서버가 게임을 종료했습니다'), true);
    });
  });

  await test.case(가운데안내, async () => {
    await test.step('시험 주소로 내 접속 끊기', async () => {
      await 안내창닫기(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 접속끊기(admin, '일반 회원');
      await 안내창.뜰때까지(20_000);
      const 창 = await game.find(안내창부품.루트);
      const [x, y, w, h] = 창?.rect ?? [0, 0, 0, 0];
      const [화면w, 화면h] = 창?.screen ?? [0, 0];
      const 가운데 = 창 !== null && x < 화면w / 2 && 화면w / 2 < x + w && y < 화면h / 2 && 화면h / 2 < y + h;
      await verify('접속 안내 창이 화면 가운데에 노출된다', 가운데, true);
    });
  });
});
