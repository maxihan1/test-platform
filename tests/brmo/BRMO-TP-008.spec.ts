import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 점검읽기 } from './helpers/entry.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 실패걸기, 점검끄기, 점검켜기 } from './helpers/game-state.helper.js';
import { 다시켜고로그인화면, 로그인, 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';
import { 로그인화면 } from './pages/login.page.js';
import { 안내창 } from './pages/popup.page.js';

const 비밀번호빈칸 = defineCase({
  tcId: 'BRMO-FN-LOGIN-006',
  name: '로그인 화면 로그인 후 게임 다시 켜고 비밀번호 칸 읽기 시 비밀번호 칸이 빈 칸으로 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 접속중글 = defineCase({
  tcId: 'BRMO-FN-LOGIN-008',
  name: '로그인 화면 [게임 시작] 버튼 선택 직후 안내 글 읽기 시 "서버에 접속하는 중…" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 확인하나 = defineCase({
  tcId: 'BRMO-FN-LOGIN-022',
  name: '로그인 화면 틀린 비밀번호로 로그인 후 안내 창 버튼 읽기 시 안내 창 버튼이 [확인] 하나만 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: z.object({ 틀린비밀번호: z.string().min(1).describe('틀린 비밀번호 — 일반 회원 비밀번호와 다른 글').default('qa-wrong-pass') }),
  expected: null,
});

const 틀린아이디본문 = defineCase({
  tcId: 'BRMO-FN-LOGIN-023',
  name: '로그인 화면 틀린 아이디로 로그인 후 안내 창 본문 읽기 시 안내 창 본문에 "아이디 또는 비밀번호가 맞지 않습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 틀린아이디: z.string().min(1).describe('틀린 아이디 — 서버에 없는 아이디').default('qa_no_such_user') }),
  expected: null,
});

const 점검본문 = defineCase({
  tcId: 'BRMO-FN-LOGIN-027',
  name: '점검 켜짐 상태에서 점검 중 로그인 후 안내 창 본문 읽기 시 안내 창 본문에 운영툴에 적은 점검 안내 문구가 노출된다',
  platforms: ['android'],
  precondition: ['점검 켜짐 상태'],
  params: z.object({ 점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구') }),
  expected: null,
});

const 서버문제본문 = defineCase({
  tcId: 'BRMO-FN-LOGIN-032',
  name: '로그인 확인 요청 실패 걸린 상태에서 로그인 확인 실패 중 로그인 후 안내 창 본문 읽기 시 안내 창 본문에 "서버에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 확인 요청 실패 걸린 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 창제목 = defineCase({
  tcId: 'BRMO-FN-LOGIN-046',
  name: '로그인 화면 로그인 창 제목 읽기 시 로그인 창 제목이 "로그인" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 아이디안내 = defineCase({
  tcId: 'BRMO-FN-LOGIN-047',
  name: '로그인 화면 아이디 칸 안내 글 읽기 시 아이디 칸 안내 글이 "아이디" 로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 비밀번호안내 = defineCase({
  tcId: 'BRMO-FN-LOGIN-048',
  name: '로그인 화면 비밀번호 칸 안내 글 읽기 시 비밀번호 칸 안내 글이 "비밀번호" 로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 버전글 = defineCase({
  tcId: 'BRMO-FN-LOGIN-050',
  name: '로그인 화면 오른쪽 아래 글 읽기 시 오른쪽 아래에 "v0.1 · Unity Boss Room 기반" 이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-008',
  name: '로그인 — 로그인 화면에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: [],
  cases: [비밀번호빈칸, 접속중글, 확인하나, 틀린아이디본문, 점검본문, 서버문제본문, 창제목, 아이디안내, 비밀번호안내, 버전글],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로그인창 = async (): Promise<로그인화면> => 로그인화면.열기(game);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(비밀번호빈칸, async () => {
    await test.step('로그인 후 게임 다시 켜고 비밀번호 칸 읽기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      await 다시켜고로그인화면(game);
      await verify('비밀번호 칸이 빈 칸으로 표시된다', await (await 로그인창()).비밀번호칸값(), '');
    });
  });

  await test.case(접속중글, async () => {
    await test.step('[게임 시작] 버튼 선택 직후 안내 글 읽기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인창();
      await 창.시도하기(일반.아이디, 일반.비밀번호);
      await verify('"서버에 접속하는 중…" 문구가 노출된다', await 창.상태줄글(), '서버에 접속하는 중…');
      await 로비화면.열기(game);
    });
  });

  await test.case(확인하나, async ({ params: 칸 }) => {
    await test.step('틀린 비밀번호로 로그인 후 안내 창 버튼 읽기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(일반.아이디, 칸.틀린비밀번호);
      const 안내 = await 안내창.뜰때까지(game);
      await verify('안내 창 버튼이 [확인] 하나만 노출된다', (await 안내.버튼글들()).join(' · '), '확인');
    });
  });

  await test.case(틀린아이디본문, async ({ params: 칸 }) => {
    await test.step('틀린 아이디로 로그인 후 안내 창 본문 읽기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(칸.틀린아이디, 일반.비밀번호);
      const 안내 = await 안내창.뜰때까지(game);
      await verify('안내 창 본문에 "아이디 또는 비밀번호가 맞지 않습니다" 문구가 노출된다', await 안내.본문(), '아이디 또는 비밀번호가 맞지 않습니다');
    });
  });

  await test.case(점검본문, async ({ params: 칸 }) => {
    await test.step('운영툴로 점검 켜기', async () => {
      await 로그인화면으로(game);
      await 점검켜기(admin, 칸.점검문구);
      await verify('점검 켜짐 상태', (await 점검읽기(admin)).enabled, true, { blocker: true });
    });
    await test.step('점검 중 로그인 후 안내 창 본문 읽기', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      const 안내 = await 안내창.뜰때까지(game);
      await verify('안내 창 본문에 운영툴에 적은 점검 안내 문구가 노출된다', (await 안내.본문줄들())[0] ?? null, 칸.점검문구);
    });
  });

  await test.case(서버문제본문, async () => {
    await test.step('로그인 확인 요청 실패 걸기', async () => {
      await 점검끄기(admin);
      await 로그인화면으로(game);
      const 걸림 = await 실패걸기(admin, '/api/login').then(() => true);
      await verify('로그인 확인 요청 실패 걸린 상태', 걸림, true, { blocker: true });
    });
    await test.step('로그인 확인 실패 중 로그인 후 안내 창 본문 읽기', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      const 안내 = await 안내창.뜰때까지(game);
      await verify('안내 창 본문에 "서버에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요" 문구가 노출된다', await 안내.본문(), '서버에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요');
    });
  });

  await test.case(창제목, async () => {
    await test.step('로그인 창 제목 읽기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await verify('로그인 창 제목이 "로그인" 으로 표시된다', await (await 로그인창()).제목(), '로그인');
    });
  });

  await test.case(아이디안내, async () => {
    await test.step('아이디 칸 안내 글 읽기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await verify('아이디 칸 안내 글이 "아이디" 로 표시된다', await (await 로그인창()).아이디안내글(), '아이디');
    });
  });

  await test.case(비밀번호안내, async () => {
    await test.step('비밀번호 칸 안내 글 읽기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await verify('비밀번호 칸 안내 글이 "비밀번호" 로 표시된다', await (await 로그인창()).비밀번호안내글(), '비밀번호');
    });
  });

  await test.case(버전글, async () => {
    await test.step('로그인 화면 오른쪽 아래 글 읽기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await verify('오른쪽 아래에 "v0.1 · Unity Boss Room 기반" 이 노출된다', await (await 로그인창()).버전글(), 'v0.1 · Unity Boss Room 기반');
    });
  });
});
