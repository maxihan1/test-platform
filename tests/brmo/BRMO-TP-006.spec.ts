import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇모두끄기, 서버상태, 손님봇켜기 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 장면, 장면기다리기 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 손님이름 = ['qatp006-1', 'qatp006-2', 'qatp006-3', 'qatp006-4', 'qatp006-5', 'qatp006-6', 'qatp006-7', 'qatp006-8'] as const;

const 여덟째입장 = defineCase({
  tcId: 'BRMO-FN-LOGIN-012',
  name: '손님 봇 7명 접속 상태에서 일반 회원으로 로그인 시 8번째 접속자로 [로비] 화면에 들어간다',
  platforms: ['android'],
  precondition: ['손님 봇 7명 접속 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 아홉째거절 = defineCase({
  tcId: 'BRMO-FN-LOGIN-013',
  name: '손님 봇 8명 접속 뒤 일반 회원으로 로그인 시 9번째 접속은 [접속 실패] 안내 창으로 거절된다',
  platforms: ['android'],
  precondition: ['손님 봇 8명 접속 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 가득문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-029',
  name: '손님 봇 8명 접속 상태에서 일반 회원으로 접속 시도 시 [접속 실패] 창에 "서버 인원이 가득 찼습니다. 잠시 뒤 다시 시도해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['손님 봇 8명 접속 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-006',
  name: '손님 봇으로 서버 인원을 채우고 접속해 8명째는 들어가고 9명째는 인원 초과 안내를 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [여덟째입장, 아홉째거절, 가득문구],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 로그인화면(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('손님 봇 모두 끄기 · 떠 있는 접속 안내 창 닫기', async () => {
    await 봇모두끄기(admin);
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(여덟째입장, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 메인메뉴로(game);
      await Promise.all(손님이름.slice(0, 7).map((이름) => 손님봇켜기(admin, 이름)));
      await verify('손님 봇 7명이 접속된다', (await 서버상태(admin)).clients, 7, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 간곳 = await 장면기다리기(game, ['CharSelect', 'BossRoom'], 40_000).catch(() => '모름');
      const 인원 = await verify('서버 접속자가 8명으로 표시된다', (await 서버상태(admin)).clients, 8);
      const 로비 = await verify('[로비] 화면이 노출된다', 간곳, 'CharSelect');
      await verify('8번째 접속자로 [로비] 화면에 들어간다', 인원 && 로비, true);
    });
  });

  await test.case(아홉째거절, async () => {
    await test.step('손님 봇 8명 접속 뒤 일반 회원으로 로그인', async () => {
      await 메인메뉴로(game);
      const 켜진 = (await 서버상태(admin)).bots;
      await Promise.all(손님이름.filter((이름) => !켜진.includes(이름)).map((이름) => 손님봇켜기(admin, 이름)));
      await verify('손님 봇 8명이 접속된다', (await 서버상태(admin)).clients, 8, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      await verify('9번째 접속은 [접속 실패] 안내 창으로 거절된다', 떴다 ? await 화면.안내창.제목() : '', '접속 실패');
    });
  });

  await test.case(가득문구, async () => {
    await test.step('일반 회원으로 접속 시도', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await verify('손님 봇 8명이 접속 중으로 표시된다', (await 서버상태(admin)).clients, 8, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify('[접속 실패] 창에 "서버 인원이 가득 찼습니다. 잠시 뒤 다시 시도해 주세요" 문구가 노출된다', 본문.includes('서버 인원이 가득 찼습니다. 잠시 뒤 다시 시도해 주세요'), true);
    });
  });
});
