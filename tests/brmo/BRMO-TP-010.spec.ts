import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { UTC분글, 점검읽기, 하루뒤정각분 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 실패걸기, 점검끄기, 점검켜기 } from './helpers/game-state.helper.js';
import { 다시켜고로그인화면, 로그인, 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';
import { 로그인화면 } from './pages/login.page.js';
import { 안내창 } from './pages/popup.page.js';

const 점검창 = defineCase({
  tcId: 'BRMO-FN-LOGIN-015',
  name: '점검 켜짐 상태에서 일반 회원으로 점검 중 로그인 시 "서버 점검 중" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['점검 켜짐 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구'),
  }),
  expected: null,
});

const 없는아이디 = defineCase({
  tcId: 'BRMO-FN-LOGIN-017',
  name: '로그인 화면 없는 아이디로 로그인 시 "로그인 실패" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 없는아이디: z.string().min(1).describe('서버에 없는 아이디').default('qa_no_such_user') }),
  expected: null,
});

const 틀린비밀번호 = defineCase({
  tcId: 'BRMO-FN-LOGIN-018',
  name: '로그인 화면 틀린 비밀번호로 로그인 시 틀린 비밀번호 안내로 "로그인 실패" 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  techniques: ['동등 분할'],
  params: z.object({ 틀린비밀번호: z.string().min(1).describe('틀린 비밀번호 — 일반 회원 비밀번호와 다른 글').default('qa-wrong-pass') }),
  expected: null,
});

const 확인실패 = defineCase({
  tcId: 'BRMO-FN-LOGIN-019',
  name: '로그인 확인 요청 실패 걸린 상태에서 로그인 확인 실패 중 로그인 시 서버 오류로 "접속 실패" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 확인 요청 실패 걸린 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 캐릭터이름 = defineCase({
  tcId: 'BRMO-FN-LOGIN-021',
  name: '로그인 화면 올바른 아이디 · 비밀번호로 로그인 시 상단 바에 캐릭터 이름이 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 연결못함 = defineCase({
  tcId: 'BRMO-FN-LOGIN-031',
  name: '와이파이 끊김 상태에서 서버에 닿지 못하는 상태에서 로그인 시 안내 창 본문에 "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['와이파이 끊김 상태'],
  params: null,
  expected: null,
});

const 가려짐 = defineCase({
  tcId: 'BRMO-FN-LOGIN-049',
  name: '로그인 화면 비밀번호 칸에 "abc123" 입력 시 비밀번호 칸 글자가 가려져 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: z.object({ 넣을비밀번호: z.string().min(1).describe('비밀번호 칸에 넣을 글').default('abc123') }),
  expected: null,
});

const 나가기창 = defineCase({
  tcId: 'BRMO-FN-LOGIN-053',
  name: '로그인 화면 [X] 버튼 선택 시 "Exit Game?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 로비이동 = defineCase({
  tcId: 'BRMO-FN-LOGIN-055',
  name: '로그인 화면 올바른 계정으로 [게임 시작] 버튼 선택 시 로비로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 점검종료시각 = defineCase({
  tcId: 'BRMO-FN-LOGIN-028',
  name: '점검 켜짐 상태에서 끝 시각이 있는 점검 중 로그인 시 점검 안내 다음 줄에 "종료 예정: " 줄이 UTC 시각으로 노출된다',
  platforms: ['android'],
  precondition: ['점검 켜짐 상태'],
  params: z.object({ 점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구') }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-010',
  name: '로그인 — 로그인 화면에서 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: [],
  cases: [점검창, 없는아이디, 틀린비밀번호, 확인실패, 캐릭터이름, 연결못함, 가려짐, 나가기창, 로비이동, 점검종료시각],
});

test(procedure, async ({ game, admin, driver, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로그인창 = async (): Promise<로그인화면> => 로그인화면.열기(game);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(점검창, async ({ params: 칸 }) => {
    await test.step('운영툴로 점검 켜기', async () => {
      await 점검켜기(admin, 칸.점검문구);
      await verify('점검 켜짐 상태', (await 점검읽기(admin)).enabled, true, { blocker: true });
    });
    await test.step('일반 회원으로 점검 중 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('"서버 점검 중" 안내 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '서버 점검 중');
    });
  });

  await test.case(없는아이디, async ({ params: 칸 }) => {
    await test.step('없는 아이디로 로그인', async () => {
      await 점검끄기(admin);
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(칸.없는아이디, 일반.비밀번호);
      await verify('"로그인 실패" 안내 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '로그인 실패');
    });
  });

  await test.case(틀린비밀번호, async ({ params: 칸 }) => {
    await test.step('틀린 비밀번호로 로그인', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(일반.아이디, 칸.틀린비밀번호);
      await verify('틀린 비밀번호 안내로 "로그인 실패" 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '로그인 실패');
    });
  });

  await test.case(확인실패, async () => {
    await test.step('로그인 확인 요청 실패 걸기', async () => {
      await 로그인화면으로(game);
      const 걸림 = await 실패걸기(admin, '/api/login').then(() => true);
      await verify('로그인 확인 요청 실패 걸린 상태', 걸림, true, { blocker: true });
    });
    await test.step('로그인 확인 실패 중 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('서버 오류로 "접속 실패" 안내 창이 노출된다', await (await 안내창.뜰때까지(game)).제목(), '접속 실패');
    });
  });

  await test.case(캐릭터이름, async () => {
    await test.step('올바른 아이디 · 비밀번호로 로그인', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      const 글 = await new HUD상단바(game).레벨이름글();
      await verify('상단 바에 캐릭터 이름이 표시된다', 글.replace(/^Lv\.\d+\s*/, ''), 일반.아이디);
    });
  });

  await test.case(연결못함, async () => {
    await test.step('서버에 닿지 못하는 상태에서 로그인', async () => {
      await 로그인화면으로(game);
      const 본문 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await verify('와이파이 끊김 상태', ((await driver.getNetworkConnection()) & 2) === 0, true, { blocker: true });
        await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
        return (await 안내창.뜰때까지(game)).본문();
      });
      await verify('안내 창 본문에 "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요" 문구가 노출된다', 본문, '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요');
    });
  });

  await test.case(가려짐, async ({ params: 칸 }) => {
    await test.step('비밀번호 칸에 "abc123" 입력', async () => {
      await 로그인화면으로(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      const 창 = await 로그인창();
      await 창.비밀번호넣기(칸.넣을비밀번호);
      await verify('비밀번호 칸 글자가 가려져 표시된다', /^\*+$/.test(await 창.비밀번호칸보이는글()), true);
    });
  });

  await test.case(나가기창, async () => {
    await test.step('로그인 화면 [X] 버튼 선택', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await verify('"Exit Game?" 확인 창이 노출된다', await (await 로그인창()).X누르고확인창글(), 'Exit Game?');
    });
  });

  await test.case(로비이동, async () => {
    await test.step('올바른 계정으로 [게임 시작] 버튼 선택', async () => {
      await 다시켜고로그인화면(game);
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      await verify('로비로 이동한다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '로비', 40), '로비');
    });
  });

  await test.case(점검종료시각, async ({ params: 칸 }) => {
    const 끝시각 = 하루뒤정각분();
    await test.step('운영툴로 끝 시각이 있는 점검 켜기', async () => {
      await 로그인화면으로(game);
      await 점검켜기(admin, 칸.점검문구, [], 끝시각.toISOString());
      await verify('점검 켜짐 상태', (await 점검읽기(admin)).enabled, true, { blocker: true });
    });
    await test.step('끝 시각이 있는 점검 중 로그인', async () => {
      await (await 로그인창()).시도하기(일반.아이디, 일반.비밀번호);
      const 줄들 = await (await 안내창.뜰때까지(game)).본문줄들();
      await verify('점검 안내 다음 줄에 "종료 예정: " 줄이 UTC 시각으로 노출된다', 줄들[1] ?? null, `종료 예정: ${UTC분글(끝시각)}`);
    });
  });
});
