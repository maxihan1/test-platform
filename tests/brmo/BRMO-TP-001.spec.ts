import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 방로비로, 봇시키기, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로, 로비로, 자리고르기, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 둘째인사 = defineCase({
  tcId: 'BRMO-FN-LOBBY-009',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 봇 다음으로 로비 진입 후 정보 상자 읽기 시 정보 상자 번호가 P2 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 확정체크 = defineCase({
  tcId: 'BRMO-FN-LOBBY-011',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 카드 확정 후 체크 표시 읽기 시 확정한 카드에 체크 표시가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 확정빛 = defineCase({
  tcId: 'BRMO-FN-LOBBY-012',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 카드 확정 후 카드 주변 읽기 시 확정한 카드 주변이 빛난다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 확정카드버튼 = defineCase({
  tcId: 'BRMO-FN-LOBBY-013',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 카드 확정 후 카드 버튼 읽기 시 확정한 카드 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 모두확정 = defineCase({
  tcId: 'BRMO-FN-LOBBY-019',
  name: '두 번째 플레이어 봇 카드 확정 상태에서 모두 확정된 뒤 [준비 취소] 버튼 읽기 시 [준비 취소] 버튼이 비활성화된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 로비 화면이 노출된다 · 화면 로그인)',
  precondition: ['두 번째 플레이어 봇 카드 확정 상태'],
  params: null,
  expected: null,
});

const 같은로비 = defineCase({
  tcId: 'BRMO-FN-LOBBY-001',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 일반 회원으로 로그인 시 서버 접속자 목록에 두 계정이 같은 로비 장면으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 서버 장면이 로비(CharSelect)로 표시된다 · 화면 BossRoom)',
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 준비취소글 = defineCase({
  tcId: 'BRMO-FN-LOBBY-010',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 첫 영웅 카드 선택 후 [준비!] 버튼 선택 시 버튼이 "준비 취소" 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 두이름 = defineCase({
  tcId: 'BRMO-FN-LOBBY-015',
  name: '두 번째 플레이어 봇 첫 카드 선택 상태에서 같은 첫 영웅 카드 선택 시 같은 카드에 두 사람 이름이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 같은 카드에 두 사람 이름이 표시된다 · 화면 한 사람 이름)',
  precondition: ['두 번째 플레이어 봇 첫 카드 선택 상태'],
  params: null,
  expected: null,
});

const 선택풀림 = defineCase({
  tcId: 'BRMO-FN-LOBBY-016',
  name: '두 번째 플레이어 봇과 같은 카드 선택 상태에서 봇이 그 카드 확정 시 내 선택이 풀려 카드에 내 이름이 노출되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-LOBBY-001 가 통과하지 못해 실행되지 않음)',
  precondition: ['두 번째 플레이어 봇과 같은 카드 선택 상태'],
  params: null,
  expected: null,
});

const 남의확정카드 = defineCase({
  tcId: 'BRMO-FN-LOBBY-017',
  name: '두 번째 플레이어 봇 첫 카드 확정 상태에서 같은 카드 선택 후 [준비!] 버튼 선택 시 버튼이 "준비 취소" 로 바뀌지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 첫 카드 확정 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-001',
  name: '로비 — 로비에서 다른 플레이어와 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: [],
  cases: [둘째인사, 확정체크, 확정빛, 확정카드버튼, 준비취소글, 남의확정카드, 선택풀림, 모두확정, 두이름, 같은로비],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 로비 = async (): Promise<로비화면> => 로비화면.열기(game);
  const 봇있나 = async (): Promise<boolean> => (await 접속읽기(admin)).bots.includes(둘째.아이디);
  const 준비풀기 = async (): Promise<void> => {
    if ((await (await 로비()).준비버튼이름()) === '준비 취소') await (await 로비()).준비누르기();
  };
  const 봇로비준비 = async (): Promise<void> => {
    if ((await 지금장면(game)) !== '로비') await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    if (!(await 봇있나())) await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
  };
  const 첫카드확정 = async (): Promise<void> => {
    if ((await (await 로비()).준비버튼이름()) === '준비 취소') return;
    await 자리고르기(game, 0);
    await (await 로비()).준비누르기();
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(둘째인사, async () => {
    await test.step('두 번째 플레이어 봇 로비 접속', async () => {
      if (!(await 봇있나())) await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
    });
    await test.step('봇 다음으로 로비 진입 후 정보 상자 읽기', async () => {
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      await verify('정보 상자 번호가 P2 로 표시된다', /P\d+/.exec(await (await 로비()).정보상자인사())?.[0] ?? null, 'P2');
    });
  });

  await test.case(확정체크, async () => {
    await test.step('카드 확정 후 체크 표시 읽기', async () => {
      await 봇로비준비();
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
      await verify('로비 화면이 노출된다', await 지금장면(game), '로비', { blocker: true });
      await 첫카드확정();
      await verify('확정한 카드에 체크 표시가 노출된다', await 바뀔때까지읽기(async () => (await 로비()).자리체크보이나(0), (보임) => 보임, 5), true);
    });
  });

  await test.case(확정빛, async () => {
    await test.step('카드 확정 후 카드 주변 읽기', async () => {
      await 봇로비준비();
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
      await verify('로비 화면이 노출된다', await 지금장면(game), '로비', { blocker: true });
      await 첫카드확정();
      await verify('확정한 카드 주변이 빛난다', await 바뀔때까지읽기(async () => (await 로비()).자리빛보이나(0), (보임) => 보임, 5), true);
    });
  });

  await test.case(확정카드버튼, async () => {
    await test.step('카드 확정 후 카드 버튼 읽기', async () => {
      await 봇로비준비();
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
      await verify('로비 화면이 노출된다', await 지금장면(game), '로비', { blocker: true });
      await 첫카드확정();
      await verify('확정한 카드 버튼이 비활성화된다', await (await 로비()).자리버튼켜짐(0), false);
    });
  });

  await test.case(준비취소글, async () => {
    await test.step('첫 영웅 카드 선택 후 [준비!] 버튼 선택', async () => {
      await 봇로비준비();
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
      await verify('로비 화면이 노출된다', await 지금장면(game), '로비', { blocker: true });
      await 준비풀기();
      await 자리고르기(game, 0);
      await (await 로비()).준비누르기();
      await verify('버튼이 "준비 취소" 로 표시된다', await (await 로비()).준비버튼이름(), '준비 취소');
    });
  });

  await test.case(남의확정카드, async () => {
    await test.step('같은 카드 선택 후 [준비!] 버튼 선택', async () => {
      const 앞이름들 = await (await 로비()).자리이름들(0);
      if (!앞이름들.includes(둘째.아이디) || 앞이름들.includes(일반.아이디)) {
        await 봇로비준비();
        await 준비풀기();
        await 봇시키기(admin, 둘째.아이디, 'seat:0');
        await 봇시키기(admin, 둘째.아이디, 'ready');
      }
      const 이름들 = await 바뀔때까지읽기(async () => (await 로비()).자리이름들(0), (들) => 들.includes(둘째.아이디) && !들.includes(일반.아이디), 10);
      await verify('두 번째 플레이어 봇 첫 카드 확정 상태', 이름들.join(' · '), 둘째.아이디, { blocker: true });
      const 화면 = await 로비();
      await 화면.자리누르기(0);
      await 화면.준비누르기();
      await verify('버튼이 "준비 취소" 로 바뀌지 않는다', (await 화면.준비버튼이름()) === '준비 취소', false);
    });
  });

  await test.case(선택풀림, async () => {
    await test.step('봇이 그 카드 확정', async () => {
      await 봇로비준비();
      await 준비풀기();
      await 봇시키기(admin, 둘째.아이디, 'seat:0');
      await 자리고르기(game, 0);
      const 이름들 = await 바뀔때까지읽기(async () => (await 로비()).자리이름들(0), (들) => 들.includes(일반.아이디) && 들.includes(둘째.아이디), 10);
      await verify('두 번째 플레이어 봇과 같은 카드 선택 상태', [...이름들].sort().join(' · '), [일반.아이디, 둘째.아이디].sort().join(' · '), { blocker: true });
      await 봇시키기(admin, 둘째.아이디, 'ready');
      const 뒤이름들 = await 바뀔때까지읽기(async () => (await 로비()).자리이름들(0), (들) => !들.includes(일반.아이디), 10);
      await verify('내 선택이 풀려 카드에 내 이름이 노출되지 않는다', 뒤이름들.includes(일반.아이디), false);
    });
  });

  await test.case(모두확정, async () => {
    await test.step('두 번째 플레이어 봇 카드 확정', async () => {
      await verify('로비 화면이 노출된다', await 지금장면(game), '로비', { blocker: true });
      await 준비풀기();
      await 봇시키기(admin, 둘째.아이디, 'seat:1');
      await 봇시키기(admin, 둘째.아이디, 'ready');
      const 잠김 = await 바뀔때까지읽기(async () => (await 로비()).자리버튼켜짐(1), (켜짐) => !켜짐, 10);
      await verify('두 번째 플레이어 봇 카드 확정 상태', 잠김, false, { blocker: true });
    });
    await test.step('모두 확정된 뒤 [준비 취소] 버튼 읽기', async () => {
      await 자리고르기(game, 0);
      await (await 로비()).준비누르기();
      await verify('[준비 취소] 버튼이 비활성화된다', await (await 로비()).준비버튼켜짐(), false);
    });
  });

  await test.case(두이름, async () => {
    await test.step('두 번째 플레이어 봇 첫 카드 선택', async () => {
      await verify('로비 화면이 노출된다', await 지금장면(game), '로비', { blocker: true });
      await 준비풀기();
      await 봇시키기(admin, 둘째.아이디, 'seat:0');
      const 이름들 = await 바뀔때까지읽기(async () => (await 로비()).자리이름들(0), (들) => 들.includes(둘째.아이디), 10);
      await verify('두 번째 플레이어 봇 첫 카드 선택 상태', 이름들.includes(둘째.아이디), true, { blocker: true });
    });
    await test.step('같은 첫 영웅 카드 선택', async () => {
      await 자리고르기(game, 0);
      const 이름들 = await 바뀔때까지읽기(async () => (await 로비()).자리이름들(0), (들) => 들.length >= 2, 10);
      await verify('같은 카드에 두 사람 이름이 표시된다', [...이름들].sort().join(' · '), [일반.아이디, 둘째.아이디].sort().join(' · '));
    });
  });

  await test.case(같은로비, async () => {
    await test.step('방을 로비로 되돌린 뒤 두 번째 플레이어 봇 접속', async () => {
      await 방로비로(admin);
      await 로그인화면으로(game);
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
    });
    await test.step('일반 회원으로 로그인', async () => {
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      const 상태 = await 접속읽기(admin);
      const 장면 = await verify('서버 장면이 로비(CharSelect)로 표시된다', 상태.scene, 'CharSelect');
      const 계정들 = await verify('서버 접속자 목록에 두 계정이 표시된다', 상태.players.map((p) => p.user).sort().join(' · '), [일반.아이디, 둘째.아이디].sort().join(' · '));
      await verify('서버 접속자 목록에 두 계정이 같은 로비 장면으로 표시된다', 장면 && 계정들, true);
    });
  });
});
