import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 봇끄기, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { 로비로, 자리고르기 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 준비로돌아감 = defineCase({
  tcId: 'BRMO-FN-LOBBY-018',
  name: '두 번째 플레이어 봇 로비 접속 · 카드 확정 상태에서 [준비 취소] 버튼 선택 시 버튼이 "준비!" 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 · 카드 확정 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 나감안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-022',
  name: '두 번째 플레이어 봇 로비 접속 상태에서 봇 접속 끊기 시 "<두 번째 플레이어> 님이 나갔습니다" 안내 글이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-002',
  name: '로비 — 로비에서 다른 플레이어와 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [준비로돌아감, 나감안내],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 봇있나 = async (): Promise<boolean> => (await 접속읽기(admin)).bots.includes(둘째.아이디);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', (await 접속읽기(admin)).players.some((p) => p.user === 일반.아이디 && !p.bot), true, { blocker: true });
  });

  await test.case(준비로돌아감, async () => {
    await test.step('두 번째 플레이어 봇 접속 후 첫 영웅 카드 확정', async () => {
      if (!(await 봇있나())) await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇이 로비에 접속한다', await 봇있나(), true, { blocker: true });
      const 로비 = await 로비화면.열기(game);
      if ((await 로비.준비버튼이름()) !== '준비 취소') {
        await 자리고르기(game, 0);
        await 로비.준비누르기();
      }
      await verify('두 번째 플레이어 봇 로비 접속 · 카드 확정 상태', await 로비.준비버튼이름(), '준비 취소', { blocker: true });
    });
    await test.step('[준비 취소] 버튼 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await 로비.준비누르기();
      await verify('버튼이 "준비!" 로 표시된다', await 로비.준비버튼이름(), '준비!');
    });
  });

  await test.case(나감안내, async () => {
    await test.step('봇 접속 끊기', async () => {
      if (!(await 봇있나())) await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇있나(), true, { blocker: true });
      const 로비 = await 로비화면.열기(game);
      await 봇끄기(admin, 둘째.아이디);
      const 안내들 = await 바뀔때까지읽기(async () => 로비.입장안내글들(), (들) => 들.some((글) => 글.includes('나갔습니다')), 15);
      await verify('"<두 번째 플레이어> 님이 나갔습니다" 안내 글이 노출된다', 안내들.find((글) => 글.includes('나갔습니다')) ?? null, `${둘째.아이디} 님이 나갔습니다`);
    });
  });
});
