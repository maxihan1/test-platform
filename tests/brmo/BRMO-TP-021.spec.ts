import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 실패걸기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { HUD알림 } from './components/hud-window.component.js';
import { 로그인화면 } from './pages/login.page.js';

const 고르기없이로비 = defineCase({
  tcId: 'BRMO-FN-CHAR-001',
  name: '로그인 화면 일반 회원으로 로그인 시 캐릭터 고르기 화면 없이 로비로 이동한다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 불러오기실패 = defineCase({
  tcId: 'BRMO-FN-CHAR-010',
  name: '캐릭터 불러오기 요청 실패 걸린 상태에서 캐릭터 불러오기 실패 중 로그인 시 "캐릭터 정보를 불러오지 못했습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['캐릭터 불러오기 요청 실패 걸린 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-021',
  name: '캐릭터 — 로그인 화면에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [고르기없이로비, 불러오기실패],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(고르기없이로비, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await verify('로그인 화면', await 지금장면(game), '로그인', { blocker: true });
      await (await 로그인화면.열기(game)).시도하기(일반.아이디, 일반.비밀번호);
      await verify('캐릭터 고르기 화면 없이 로비로 이동한다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '로비', 40), '로비');
    });
  });

  await test.case(불러오기실패, async () => {
    await test.step('캐릭터 불러오기 요청 실패 걸기', async () => {
      await 로그인화면으로(game);
      const 걸림 = await 실패걸기(admin, '/api/getplayercharacters').then(() => true);
      await verify('캐릭터 불러오기 요청 실패 걸린 상태', 걸림, true, { blocker: true });
    });
    await test.step('캐릭터 불러오기 실패 중 로그인', async () => {
      await (await 로그인화면.열기(game)).시도하기(일반.아이디, 일반.비밀번호);
      const 알림들 = await 바뀔때까지읽기(async () => new HUD알림(game).알림글들(), (들) => 들.some((글) => 글.includes('캐릭터 정보')), 30);
      await verify('"캐릭터 정보를 불러오지 못했습니다" 오류 알림이 노출된다', 알림들.find((글) => 글.includes('캐릭터 정보')) ?? null, '캐릭터 정보를 불러오지 못했습니다');
    });
  });
});
