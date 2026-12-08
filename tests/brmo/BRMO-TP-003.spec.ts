import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안내창닫기, 메인메뉴로, 장면 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 틀린비밀번호 = 'qa-wrong-pass-003';

const 시작잠김 = defineCase({
  tcId: 'BRMO-FN-LOGIN-007',
  name: '로그인 화면 틀린 비밀번호로 [게임 시작] 버튼 선택 시 [게임 시작] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 틀린 비밀번호 입력 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 실패창 = defineCase({
  tcId: 'BRMO-FN-LOGIN-018',
  name: '로그인 화면 비밀번호 입력칸에 틀린 비밀번호 입력 후 [게임 시작] 선택 시 [로그인 실패] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 실패문구 = defineCase({
  tcId: 'BRMO-FN-LOGIN-023',
  name: '로그인 화면 틀린 비밀번호로 접속 시도 시 [로그인 실패] 창에 "아이디 또는 비밀번호가 맞지 않습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 확인하나 = defineCase({
  tcId: 'BRMO-FN-LOGIN-022',
  name: '로그인 화면 틀린 비밀번호로 접속 시도 후 안내 창 대기 시 안내 창에 [확인] 버튼 하나만 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 시작풀림 = defineCase({
  tcId: 'BRMO-FN-LOGIN-009',
  name: '로그인 화면 [게임 시작] 선택 후 [로그인 실패] 안내 창 대기 시 [게임 시작] 버튼이 다시 활성화된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 틀린 비밀번호 입력 상태'],
  params: null,
  expected: null,
});

const 그대로머묾 = defineCase({
  tcId: 'BRMO-FN-LOGIN-055',
  name: '로그인 화면 틀린 비밀번호로 [게임 시작] 선택 후 안내 창 [확인] 선택 시 로그인 화면에 그대로 머문다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 없는아이디 = defineCase({
  tcId: 'BRMO-FN-LOGIN-017',
  name: '로그인 화면 아이디 입력칸에 없는 아이디 입력 후 [게임 시작] 선택 시 [로그인 실패] 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-003',
  name: '틀린 아이디 · 비밀번호로 [게임 시작]을 눌러 접속 중 표시와 [로그인 실패] 안내 창을 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [시작잠김, 실패창, 실패문구, 확인하나, 시작풀림, 그대로머묾, 없는아이디],
});

test(procedure, async ({ game, params }) => {
  const 화면 = new 로그인화면(game);
  const 아이디 = params.loginId ?? '';

  await test.cleanup('떠 있는 접속 안내 창 닫기 — 바꾼 서버 상태 없음', async () => {
    await 안내창닫기(game);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(시작잠김, async () => {
    await test.step('틀린 비밀번호로 [게임 시작] 버튼 선택', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      await verify('[게임 시작] 버튼이 비활성화된다', await 화면.게임시작눌림기다리기(false), false);
    });
  });

  await test.case(실패창, async () => {
    await test.step('비밀번호 입력칸에 틀린 비밀번호 입력 후 [게임 시작] 선택', async () => {
      await 안내창닫기(game);
      await 화면.게임시작눌림기다리기(true);
      await verify('로그인 화면에 [게임 시작] 버튼이 활성화된다', await 화면.게임시작눌림(), true, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      await verify('[로그인 실패] 안내 창이 노출된다', 떴다 ? await 화면.안내창.제목() : '', '로그인 실패');
    });
  });

  await test.case(실패문구, async () => {
    await test.step('틀린 비밀번호로 접속 시도', async () => {
      await 안내창닫기(game);
      await 화면.게임시작눌림기다리기(true);
      await verify('로그인 화면에 [게임 시작] 버튼이 활성화된다', await 화면.게임시작눌림(), true, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      const 본문 = 떴다 ? await 화면.안내창.본문() : '';
      await verify('[로그인 실패] 창에 "아이디 또는 비밀번호가 맞지 않습니다" 문구가 노출된다', 본문.includes('아이디 또는 비밀번호가 맞지 않습니다'), true);
    });
  });

  await test.case(확인하나, async () => {
    await test.step('틀린 비밀번호로 접속 시도 후 안내 창 대기', async () => {
      await 안내창닫기(game);
      await 화면.게임시작눌림기다리기(true);
      await verify('로그인 화면에 [게임 시작] 버튼이 활성화된다', await 화면.게임시작눌림(), true, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      const 버튼 = 떴다 ? (await 화면.안내창.버튼들()).join(', ') : '';
      await verify('안내 창에 [확인] 버튼 하나만 노출된다', 버튼, 'Confirm Button');
    });
  });

  await test.case(시작풀림, async () => {
    await test.step('[게임 시작] 선택 후 [로그인 실패] 안내 창 대기', async () => {
      await 안내창닫기(game);
      await 화면.게임시작눌림기다리기(true);
      await verify('로그인 화면에 [게임 시작] 버튼이 활성화된다', await 화면.게임시작눌림(), true, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      await 화면.안내창.뜰때까지(20_000);
      await verify('[게임 시작] 버튼이 다시 활성화된다', await 화면.게임시작눌림기다리기(true), true);
    });
  });

  await test.case(그대로머묾, async () => {
    await test.step('틀린 비밀번호로 [게임 시작] 선택 후 안내 창 [확인] 선택', async () => {
      await 안내창닫기(game);
      await 화면.게임시작눌림기다리기(true);
      await verify('로그인 화면에 [게임 시작] 버튼이 활성화된다', await 화면.게임시작눌림(), true, { blocker: true });
      await 화면.아이디넣기(아이디);
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      await 화면.안내창.뜰때까지(20_000);
      await 화면.안내창.확인();
      await verify('로그인 화면에 그대로 머문다', await 장면(game), 'MainMenu');
    });
  });

  await test.case(없는아이디, async () => {
    await test.step('아이디 입력칸에 없는 아이디 입력 후 [게임 시작] 선택', async () => {
      await 안내창닫기(game);
      await 화면.게임시작눌림기다리기(true);
      await verify('로그인 화면에 [게임 시작] 버튼이 활성화된다', await 화면.게임시작눌림(), true, { blocker: true });
      await 화면.아이디넣기('qa_no_such_user_017');
      await 화면.비밀번호넣기(틀린비밀번호);
      await 화면.게임시작누르기();
      const 떴다 = await 화면.안내창.뜰때까지(20_000).then(
        () => true,
        () => false,
      );
      await verify('[로그인 실패] 안내 창이 노출된다', 떴다 ? await 화면.안내창.제목() : '', '로그인 실패');
    });
  });
});
