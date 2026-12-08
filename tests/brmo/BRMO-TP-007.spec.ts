import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇모두끄기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 중복거절 = defineCase({
  tcId: 'BRMO-FN-LOGIN-020',
  name: '일반 회원 계정 봇 접속 상태에서 일반 회원으로 로그인 시 로비로 넘어가지 않고 [접속 실패] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 계정 봇 접속 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 중복문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-030',
  name: '일반 회원 계정 봇 접속 상태에서 일반 회원으로 접속 시도 시 [접속 실패] 창에 "같은 계정으로 이미 접속 중입니다. 다른 기기의 접속을 끊고 다시 시도해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 계정 봇 접속 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-007',
  name: '같은 계정 봇이 접속한 채 폰으로 같은 계정에 로그인해 중복 접속 안내를 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [중복거절, 중복문구],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 로그인화면(game);
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 봇접속중 = async (): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디 && p.bot);

  await test.cleanup('일반 회원 계정 봇 끄기 · 떠 있는 접속 안내 창 닫기', async () => {
    await 봇모두끄기(admin);
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입 후 일반 회원 계정 봇 켜기', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
    await 봇켜기(admin, '일반 회원');
  });

  await test.case(중복거절, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 안내창닫기(game);
      await verify('일반 회원 계정 봇이 접속된다', await 봇접속중(), true, {
        blocker: true,
      });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      const 안넘어감 = await verify('로비로 넘어가지 않는다', await 장면(game), 'MainMenu');
      const 창 = await verify('[접속 실패] 창 제목이 노출된다', 떴다 ? await 화면.안내창.제목() : '', '접속 실패');
      await verify('로비로 넘어가지 않고 [접속 실패] 안내 창이 노출된다', 안넘어감 && 창, true);
    });
  });

  await test.case(중복문구, async () => {
    await test.step('일반 회원으로 접속 시도', async () => {
      await 안내창닫기(game);
      await verify('일반 회원 계정 봇이 접속 중으로 표시된다', await 봇접속중(), true, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify('[접속 실패] 창에 "같은 계정으로 이미 접속 중입니다. 다른 기기의 접속을 끊고 다시 시도해 주세요" 문구가 노출된다', 본문.includes('같은 계정으로 이미 접속 중입니다. 다른 기기의 접속을 끊고 다시 시도해 주세요'), true);
    });
  });
});
