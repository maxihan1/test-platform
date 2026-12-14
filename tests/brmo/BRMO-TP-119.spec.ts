import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 글색 = (원문: string): string | null => /<color=(#[0-9A-Fa-f]{6})>/.exec(원문)?.[1]?.toUpperCase() ?? null;

const 접속중회색 = defineCase({
  tcId: 'BRMO-FN-WIN-015',
  name: '로그인 화면 [게임 시작] 버튼 선택 직후 접속 중 글 색 읽기 시 "서버에 접속하는 중…" 글이 회색 #B8AE99 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: "서버에 접속하는 중…" 글이 회색 #B8AE99 로 표시된다 · 화면 null)',
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 오류빨강 = defineCase({
  tcId: 'BRMO-FN-WIN-016',
  name: '로그인 화면 빈 칸으로 [게임 시작] 후 오류 줄 색 읽기 시 입력 오류 줄이 빨강 #FF6B5C 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 입력 오류 줄이 빨강 #FF6B5C 로 표시된다 · 화면 null)',
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-119',
  name: '화면 공통 — 로그인 화면에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [오류빨강, 접속중회색],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(오류빨강, async () => {
    await test.step('빈 칸으로 [게임 시작] 후 오류 줄 색 읽기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인화면.열기(game);
      await 창.시도하기('', '');
      await verify('입력 오류 줄이 빨강 #FF6B5C 로 표시된다', 글색(await 창.상태줄원문()), '#FF6B5C');
    });
  });

  await test.case(접속중회색, async () => {
    await test.step('[게임 시작] 버튼 선택 직후 접속 중 글 색 읽기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인화면.열기(game);
      await 창.시도하기(일반.아이디, 일반.비밀번호);
      const 원문 = await 바뀔때까지읽기(async (): Promise<string> => 창.상태줄원문(), (글) => 글.includes('접속'), 5);
      await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '로비', 40);
      await verify('"서버에 접속하는 중…" 글이 회색 #B8AE99 로 표시된다', 글색(원문), '#B8AE99');
    });
  });
});
