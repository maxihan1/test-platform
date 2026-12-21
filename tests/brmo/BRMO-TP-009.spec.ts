import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 다시켜고로그인화면, 로그인, 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 안내창 } from './pages/popup.page.js';

const 오른쪽위버튼 = defineCase({
  tcId: 'BRMO-FN-LOGIN-051',
  name: '로그인 화면 오른쪽 위 버튼 읽기 시 오른쪽 위에 [X] 버튼과 톱니바퀴가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 실패뒤화면 = defineCase({
  tcId: 'BRMO-FN-LOGIN-056',
  name: '로그인 화면 틀린 비밀번호로 [게임 시작] 후 화면 읽기 시 로그인 화면에 접속 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 틀린비밀번호: z.string().min(1).describe('틀린 비밀번호 — 일반 회원 비밀번호와 다른 글').default('qa-wrong-pass') }),
  expected: null,
});

const 앞뒤공백 = defineCase({
  tcId: 'BRMO-FN-LOGIN-001',
  name: '로그인 화면 아이디 칸에 앞뒤 공백을 붙인 아이디 입력 후 [게임 시작] 버튼 선택 시 로비로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 아이디비움 = defineCase({
  tcId: 'BRMO-FN-LOGIN-002',
  name: '로그인 화면 아이디 칸 비움 상태에서 [게임 시작] 버튼 선택 시 창 아래에 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 비밀번호비움 = defineCase({
  tcId: 'BRMO-FN-LOGIN-003',
  name: '로그인 화면 비밀번호 칸 비움 상태에서 [게임 시작] 버튼 선택 시 비밀번호 빈 칸 안내로 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 공백만 = defineCase({
  tcId: 'BRMO-FN-LOGIN-004',
  name: '로그인 화면 아이디 칸에 공백만 입력 후 [게임 시작] 버튼 선택 시 공백만 넣은 아이디 안내로 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 공백아이디: z.string().min(1).regex(/^\s+$/).describe('공백만 든 아이디 — 띄어쓰기만').default('   ') }),
  expected: null,
});

const 마지막아이디 = defineCase({
  tcId: 'BRMO-FN-LOGIN-005',
  name: '로그인 화면 로그인 후 게임 다시 켜기 시 아이디 칸에 마지막으로 시도한 아이디가 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 시작버튼꺼짐 = defineCase({
  tcId: 'BRMO-FN-LOGIN-007',
  name: '로그인 화면 아이디 · 비밀번호 입력 후 [게임 시작] 버튼 선택 시 [게임 시작] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 확인뒤켜짐 = defineCase({
  tcId: 'BRMO-FN-LOGIN-009',
  name: '틀린 비밀번호 입력 상태에서 [게임 시작] 버튼 선택 후 안내 창 [확인] 버튼 선택 시 [게임 시작] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['틀린 비밀번호 입력 상태'],
  params: z.object({ 틀린비밀번호: z.string().min(1).describe('틀린 비밀번호 — 일반 회원 비밀번호와 다른 글').default('qa-wrong-pass') }),
  expected: null,
});

const 확인뒤접속글없음 = defineCase({
  tcId: 'BRMO-FN-LOGIN-010',
  name: '틀린 비밀번호 입력 상태에서 접속 실패 뒤 안내 창 [확인] 버튼 선택 시 "서버에 접속하는 중…" 문구가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['틀린 비밀번호 입력 상태'],
  params: z.object({ 틀린비밀번호: z.string().min(1).describe('틀린 비밀번호 — 일반 회원 비밀번호와 다른 글').default('qa-wrong-pass') }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-009',
  name: '로그인 — 로그인 화면에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: [],
  cases: [오른쪽위버튼, 실패뒤화면, 앞뒤공백, 아이디비움, 비밀번호비움, 공백만, 마지막아이디, 시작버튼꺼짐, 확인뒤켜짐, 확인뒤접속글없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로그인창 = async (): Promise<로그인화면> => 로그인화면.열기(game);
  const 장면기다리기 = async (바라는: string): Promise<string> => 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === 바라는, 40);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(오른쪽위버튼, async () => {
    await test.step('로그인 화면 오른쪽 위 버튼 읽기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 버튼 = await (await 로그인창()).오른쪽위버튼보이나();
      const X = await verify('오른쪽 위에 [X] 버튼이 노출된다', 버튼.X, true);
      const 톱니 = await verify('오른쪽 위에 톱니바퀴가 노출된다', 버튼.톱니바퀴, true);
      await verify('오른쪽 위에 [X] 버튼과 톱니바퀴가 노출된다', X && 톱니, true);
    });
  });

  await test.case(실패뒤화면, async ({ params: 칸 }) => {
    await test.step('틀린 비밀번호로 [게임 시작] 후 화면 읽기', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(일반.아이디, 칸.틀린비밀번호);
      await 안내창.뜰때까지(game);
      const 화면 = await verify('로그인 화면이 노출된다', await 지금장면(game), '로그인');
      const 창 = await verify('접속 안내 창이 노출된다', await 안내창.떠있나(game), true);
      await verify('로그인 화면에 접속 안내 창이 노출된다', 화면 && 창, true);
    });
  });

  await test.case(앞뒤공백, async () => {
    await test.step('아이디 칸에 앞뒤 공백을 붙인 아이디 입력 후 [게임 시작] 버튼 선택', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(` ${일반.아이디} `, 일반.비밀번호);
      await verify('로비로 이동한다', await 장면기다리기('로비'), '로비');
    });
  });

  await test.case(아이디비움, async () => {
    await test.step('아이디 칸 비움 상태에서 [게임 시작] 버튼 선택', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인창();
      await 창.시도하기('', 일반.비밀번호);
      await verify('창 아래에 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다', await 창.상태줄글(), '아이디와 비밀번호를 입력해 주세요');
    });
  });

  await test.case(비밀번호비움, async () => {
    await test.step('비밀번호 칸 비움 상태에서 [게임 시작] 버튼 선택', async () => {
      await 다시켜고로그인화면(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인창();
      await verify('로그인 창 상태 줄이 빈 칸으로 표시된다', await 창.상태줄글(), '', { blocker: true });
      await 창.시도하기(일반.아이디, '');
      await verify('비밀번호 빈 칸 안내로 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다', await 창.상태줄글(), '아이디와 비밀번호를 입력해 주세요');
    });
  });

  await test.case(공백만, async ({ params: 칸 }) => {
    await test.step('아이디 칸에 공백만 입력 후 [게임 시작] 버튼 선택', async () => {
      await 다시켜고로그인화면(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인창();
      await verify('로그인 창 상태 줄이 빈 칸으로 표시된다', await 창.상태줄글(), '', { blocker: true });
      await 창.시도하기(칸.공백아이디, 일반.비밀번호);
      await verify('공백만 넣은 아이디 안내로 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다', await 창.상태줄글(), '아이디와 비밀번호를 입력해 주세요');
    });
  });

  await test.case(마지막아이디, async () => {
    await test.step('로그인 후 게임 다시 켜기', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      await 다시켜고로그인화면(game);
      await verify('아이디 칸에 마지막으로 시도한 아이디가 표시된다', await (await 로그인창()).아이디칸값(), 일반.아이디);
    });
  });

  await test.case(시작버튼꺼짐, async () => {
    await test.step('아이디 · 비밀번호 입력 후 [게임 시작] 버튼 선택', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인창();
      await 창.시도하기(일반.아이디, 일반.비밀번호);
      await verify('[게임 시작] 버튼이 비활성화된다', await 창.게임시작켜짐(), false);
      await 장면기다리기('로비');
    });
  });

  await test.case(확인뒤켜짐, async ({ params: 칸 }) => {
    await test.step('틀린 비밀번호 입력', async () => {
      await 로그인화면으로(game);
      const 창 = await 로그인창();
      await 창.아이디넣기(일반.아이디);
      await 창.비밀번호넣기(칸.틀린비밀번호);
      await verify('틀린 비밀번호 입력 상태', (await 창.비밀번호칸보이는글()).length, 칸.틀린비밀번호.length, { blocker: true });
    });
    await test.step('[게임 시작] 버튼 선택 후 안내 창 [확인] 버튼 선택', async () => {
      const 창 = await 로그인창();
      await 창.게임시작누르기();
      await (await 안내창.뜰때까지(game)).확인누르기();
      await verify('[게임 시작] 버튼이 활성화된다', await 창.게임시작켜짐(), true);
    });
  });

  await test.case(확인뒤접속글없음, async ({ params: 칸 }) => {
    await test.step('틀린 비밀번호 다시 입력', async () => {
      await 로그인화면으로(game);
      const 창 = await 로그인창();
      await 창.아이디넣기(일반.아이디);
      await 창.비밀번호넣기(칸.틀린비밀번호);
      await verify('틀린 비밀번호 입력 상태', (await 창.비밀번호칸보이는글()).length, 칸.틀린비밀번호.length, { blocker: true });
    });
    await test.step('접속 실패 뒤 안내 창 [확인] 버튼 선택', async () => {
      const 창 = await 로그인창();
      await 창.게임시작누르기();
      await (await 안내창.뜰때까지(game)).확인누르기();
      await verify('"서버에 접속하는 중…" 문구가 노출되지 않는다', (await 창.상태줄글()).includes('서버에 접속하는 중'), false);
    });
  });
});
