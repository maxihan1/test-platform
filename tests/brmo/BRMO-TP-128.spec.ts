import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 방로비로, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로, 자리고르기, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 카드이름 = defineCase({
  tcId: 'BRMO-FN-LOBBY-005',
  name: '로비 화면 첫 영웅 카드 선택 후 카드 이름 읽기 시 카드에 로그인 아이디가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 고르기전안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-008',
  name: '로비 화면 카드 고르기 전 정보 상자 읽기 시 정보 상자에 "직업을 선택하세요" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 바탕켜짐 = defineCase({
  tcId: 'BRMO-FN-LOBBY-004',
  name: '로비 화면 첫 영웅 카드 선택 시 고른 카드의 바탕이 켜진다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 시작안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-014',
  name: '로비 화면 혼자 카드 확정 시 로비에 "Get Ready!" 안내가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 삼초뒤던전 = defineCase({
  tcId: 'BRMO-FN-LOBBY-020',
  name: '로비 화면 혼자 카드 확정 후 3초 기다리기 시 3초 뒤 던전 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({ 허용오차초: z.number().min(0).describe('던전 이동 시각 허용 오차(초) — test-design 허용 오차').default(0.3) }),
  expected: null,
});

const 혼자인원 = defineCase({
  tcId: 'BRMO-FN-LOBBY-003',
  name: '로비 화면 혼자 로비 진입 후 접속 인원 읽기 시 로비에 "1명 접속 중" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 첫째인사 = defineCase({
  tcId: 'BRMO-FN-LOBBY-007',
  name: '로비 화면 혼자 로비 진입 후 정보 상자 읽기 시 정보 상자에 "환영합니다, P1!" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 입장안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-021',
  name: '로비 화면 두 번째 플레이어 봇 로비 입장 시 "<두 번째 플레이어> 님이 입장했습니다" 안내 글이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-128',
  name: '로비 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [카드이름, 고르기전안내, 바탕켜짐, 시작안내, 삼초뒤던전, 혼자인원, 첫째인사, 입장안내],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 로비 = async (): Promise<로비화면> => 로비화면.열기(game);
  const 새로로비 = async (): Promise<void> => {
    await 방로비로(admin);
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다(방을 로비로)', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(카드이름, async () => {
    await test.step('첫 영웅 카드 선택 후 카드 이름 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 자리고르기(game, 0);
      await verify('카드에 로그인 아이디가 표시된다', (await (await 로비()).자리이름들(0)).join(' · '), 일반.아이디);
    });
  });

  await test.case(고르기전안내, async () => {
    await test.step('카드 고르기 전 정보 상자 읽기', async () => {
      await 새로로비();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('정보 상자에 "직업을 선택하세요" 가 표시된다', await (await 로비()).정보상자안내(), '직업을 선택하세요');
    });
  });

  await test.case(바탕켜짐, async () => {
    await test.step('첫 영웅 카드 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 자리고르기(game, 0);
      await verify('고른 카드의 바탕이 켜진다', await 바뀔때까지읽기(async () => (await 로비()).자리바탕켜짐(0), (켜짐) => 켜짐, 5), true);
    });
  });

  await test.case(시작안내, async () => {
    await test.step('혼자 카드 확정', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 자리고르기(game, 0);
      const 화면 = await 로비();
      await 화면.준비누르기();
      await verify('로비에 "Get Ready!" 안내가 노출된다', await 화면.시작안내기다리기(), 'Get Ready!');
    });
  });

  await test.case(삼초뒤던전, async ({ params: 칸 }) => {
    await test.step('혼자 카드 확정 후 3초 기다리기', async () => {
      await 새로로비();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 자리고르기(game, 0);
      const 화면 = await 로비();
      await 화면.준비누르기();
      const 시작 = Date.now();
      await 화면.불러오는중글(15);
      const 걸린초 = (Date.now() - 시작) / 1000;
      const 던전 = await verify('던전 장면으로 넘어간다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (값) => 값 === '던전', 60), '던전');
      const 때 = await verify('3초 뒤 장면 바꾸기가 시작된다', 걸린초 >= 3 - 칸.허용오차초 && 걸린초 <= 3 + 칸.허용오차초, true);
      await verify('3초 뒤 던전 화면으로 이동한다', 던전 && 때, true);
    });
  });

  await test.case(혼자인원, async () => {
    await test.step('혼자 로비 진입 후 접속 인원 읽기', async () => {
      await 새로로비();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('로비에 "1명 접속 중" 이 표시된다', await (await 로비()).접속인원글(), '1명 접속 중');
    });
  });

  await test.case(첫째인사, async () => {
    await test.step('혼자 로비 진입 후 정보 상자 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('정보 상자에 "환영합니다, P1!" 이 표시된다', await (await 로비()).정보상자인사(), '환영합니다, P1!');
    });
  });

  await test.case(입장안내, async () => {
    await test.step('두 번째 플레이어 봇 로비 입장', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇이 로비에 들어온다', (await 접속읽기(admin)).bots.includes(둘째.아이디), true, { blocker: true });
      const 안내들 = await 바뀔때까지읽기(async () => (await 로비()).입장안내글들(), (들) => 들.some((글) => 글.includes(`${둘째.아이디} 님이 입장했습니다`)), 15);
      await verify('"<두 번째 플레이어> 님이 입장했습니다" 안내 글이 노출된다', 안내들.find((글) => 글.includes(`${둘째.아이디} 님이 입장했습니다`)) ?? null, `${둘째.아이디} 님이 입장했습니다`);
    });
  });
});
