import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록기다리기, 봇켜기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 길드창 } from './pages/guild.page.js';

const 빈초대 = defineCase({
  tcId: 'BRMO-FN-DUP-009',
  name: '길드장 상태에서 초대 칸을 비우고 [초대] 버튼 선택 시 길드 초대 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['길드장 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    길드이름: z.string().optional().describe('만들 길드 이름 — 비우면 "QA" 뒤에 시각 숫자를 붙여 짓는다'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-121',
  name: '중복 입력 — 로비에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [빈초대],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다(길드 · 골드)', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(빈초대, async ({ params: 칸 }) => {
    await test.step('골드를 맞춘 뒤 길드 만들기 · 두 번째 플레이어 봇 접속', async () => {
      await GM골드(game, 600);
      const 길드 = await 길드창.열기(game);
      if (!(await 길드.길드있음())) await 길드.만들기(칸.길드이름 ?? `QA${String(Date.now() % 1_000_000)}`);
      const 있음 = await 바뀔때까지읽기(async () => 길드.길드있음(), (값) => 값, 10);
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇이 접속한다', (await 접속읽기(admin)).bots.includes(둘째.아이디), true, { blocker: true });
      await verify('길드장 상태', 있음 && (await 길드.초대칸있나()), true, { blocker: true });
    });
    await test.step('초대 칸을 비우고 [초대] 버튼 선택', async () => {
      const 길드 = await 길드창.열기(game);
      await 길드.초대('');
      const 초대줄 = await 봇기록기다리기(admin, 둘째.아이디, (줄) => 줄.type === 'invite', 5);
      await verify('길드 초대 알림이 노출되지 않는다', 초대줄 !== null, false);
      await 길드.닫기();
    });
  });
});
