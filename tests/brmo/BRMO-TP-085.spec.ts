import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기 } from './helpers/game-state.helper.js';
import { 구역줄수, 봇과친구, 봇새줄, 봇접속상태, 봇줄글, 봇켜두기, 초대창치우기, 친구파티새로열기, 친구파티줄기다리기, 친구파티줄남은글 } from './helpers/social.helper.js';
import { 다시켜고로그인화면, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림모으기 } from './helpers/wait.helper.js';
import { 안내창 } from './pages/popup.page.js';

const 받은신청맨위 = defineCase({
  tcId: 'BRMO-FN-FRIEND-005',
  name: '로비 봇 친구 신청 뒤 친구 · 파티 창 진입 시 맨 위 "받은 친구 신청"에 <두 번째 플레이어> 줄이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player4Id: z.string().describe('네 번째 플레이어 아이디').optional().meta({ secret: true, account: '네 번째 플레이어' }),
    player4Password: z.string().describe('네 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '네 번째 플레이어' }),
  }),
  expected: null,
});

const 다시접속친구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-008',
  name: '로비 게임을 다시 켜 다시 접속 후 친구 · 파티 창 진입 시 다시 접속한 뒤에도 친구 목록에 <두 번째 플레이어> 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 친구셋 = defineCase({
  tcId: 'BRMO-FN-FRIEND-013',
  name: '로비 봇 셋과 친구 맺기 후 친구 · 파티 창 진입 시 친구 목록에 3명이 표시된다',
  platforms: ['android'],
  precondition: ['두 · 세 · 네 번째 플레이어 봇 3명 로비 접속 상태'],
  params: null,
  expected: null,
});

const 삭제확인창없음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-015',
  name: '로비 친구 줄 [삭제] 버튼 선택 후 확인 창 찾기 시 친구 삭제 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 삭제알림없음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-016',
  name: '로비 친구 줄 [삭제] 버튼 선택 후 알림 읽기 시 친구 삭제 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 받은신청보임 = defineCase({
  tcId: 'BRMO-FN-FRIEND-030',
  name: '로비 친구 · 파티 창 진입 시 "받은 친구 신청" 이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

const 이름칸신청 = defineCase({
  tcId: 'BRMO-FN-FRIEND-001',
  name: '로비 이름 칸에 "<두 번째 플레이어>" 입력 후 [친구 신청] 버튼 선택 시 봇 기록에 친구 신청 초대가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 신청창뜸 = defineCase({
  tcId: 'BRMO-FN-FRIEND-003',
  name: '로비 봇이 일반 회원에게 친구 신청 시 "친구 신청" 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 줄에서수락 = defineCase({
  tcId: 'BRMO-FN-FRIEND-006',
  name: '로비 "받은 친구 신청" 줄 [수락] 버튼 선택 시 친구 목록에 <두 번째 플레이어> 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

const 창에서수락 = defineCase({
  tcId: 'BRMO-FN-FRIEND-007',
  name: '로비 "친구 신청" 창 [수락] 버튼 선택 시 내 친구 목록에 <두 번째 플레이어> 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-085',
  name: '친구 — 로비에서 다른 플레이어와 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [받은신청맨위, 다시접속친구, 친구셋, 삭제확인창없음, 삭제알림없음, 받은신청보임, 이름칸신청, 신청창뜸, 줄에서수락, 창에서수락],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');
  const 넷째 = 계정꺼내기(params.player4Id, params.player4Password, '네 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 · 세 · 네 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째, 셋째, 넷째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 친구맞추기 = async (): Promise<string | null> => {
    await 초대창치우기(game, '수락');
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    await 봇과친구(game, admin, 둘째.아이디, 일반.아이디);
    return (await (await 친구파티새로열기(game)).친구줄찾기(둘째.아이디))?.글 ?? null;
  };

  await test.case(받은신청맨위, async () => {
    await test.step('봇 친구 신청 뒤 친구 · 파티 창 진입', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 친구파티줄기다리기(창, '받은 친구 신청', 둘째.아이디);
      const 줄들 = await 창.줄들();
      await verify('맨 위 "받은 친구 신청"에 <두 번째 플레이어> 줄이 표시된다', 줄들.slice(0, 2).join(' · ') || null, `받은 친구 신청 · ${둘째.아이디}`);
    });
  });

  await test.case(다시접속친구, async () => {
    await test.step('게임을 다시 켜 다시 접속 후 친구 · 파티 창 진입', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 창 = await 친구파티새로열기(game);
      await verify('다시 접속한 뒤에도 친구 목록에 <두 번째 플레이어> 가 표시된다', await 친구파티줄기다리기(창, '친구', 둘째.아이디), `${둘째.아이디}`);
    });
  });

  await test.case(친구셋, async () => {
    await test.step('봇 셋과 친구 맺기 후 친구 · 파티 창 진입', async () => {
      await 초대창치우기(game, '수락');
      const 봇들 = [둘째, 셋째, 넷째];
      for (const 봇 of 봇들) await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      const 접속들: string[] = [];
      for (const 봇 of 봇들) 접속들.push(await 봇접속상태(admin, 봇.아이디));
      await verify('두 · 세 · 네 번째 플레이어 봇 3명 로비 접속 상태', 접속들.filter((x) => x === '로비 접속').length, 3, { blocker: true });
      for (const 봇 of 봇들) await 봇과친구(game, admin, 봇.아이디, 일반.아이디);
      const 창 = await 친구파티새로열기(game);
      await verify('친구 목록에 3명이 표시된다', await 구역줄수(창, '친구'), 3);
    });
  });

  await test.case(삭제확인창없음, async () => {
    await test.step('친구 줄 [삭제] 버튼 선택 후 확인 창 찾기', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await 창.친구삭제(둘째.아이디);
      await 친구파티줄남은글(창, '친구', 둘째.아이디);
      await verify('친구 삭제 확인 창이 노출되지 않는다', await 안내창.떠있나(game), false);
    });
  });

  await test.case(삭제알림없음, async () => {
    await test.step('친구 줄 [삭제] 버튼 선택 후 알림 읽기', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구삭제(둘째.아이디);
      await 친구파티줄남은글(창, '친구', 둘째.아이디);
      await verify('친구 삭제 알림이 노출되지 않는다', (await 새알림모으기(game, 앞알림, 3)).length, 0);
    });
  });

  await test.case(받은신청보임, async () => {
    await test.step('친구 · 파티 창 진입', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 창 = await 친구파티새로열기(game);
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await verify('두 번째 플레이어 친구 신청 받은 상태', await 친구파티줄기다리기(창, '받은 친구 신청', 둘째.아이디), 둘째.아이디, { blocker: true });
      await verify('"받은 친구 신청" 이 노출된다', (await 창.줄목록()).find((줄) => 줄.머리 && 줄.구역 === '받은 친구 신청')?.글 ?? null, '받은 친구 신청');
    });
  });

  await test.case(이름칸신청, async () => {
    await test.step('이름 칸에 "<두 번째 플레이어>" 입력 후 [친구 신청] 버튼 선택', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.친구신청(둘째.아이디);
      await verify('봇 기록에 친구 신청 초대가 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'invite'), 'From'), 일반.아이디);
    });
  });

  await test.case(신청창뜸, async () => {
    await test.step('봇이 일반 회원에게 친구 신청', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, `friend_decline:${일반.아이디}`);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '친구 신청');
      await verify('"친구 신청" 창이 노출된다', await 뜬창.제목(), '친구 신청');
    });
  });

  await test.case(줄에서수락, async () => {
    await test.step('"받은 친구 신청" 줄 [수락] 버튼 선택', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      if (!(await 초대창.떠있나(game))) await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 창 = await 친구파티새로열기(game);
      await verify('두 번째 플레이어 친구 신청 받은 상태', await 친구파티줄기다리기(창, '받은 친구 신청', 둘째.아이디), 둘째.아이디, { blocker: true });
      await 창.받은신청수락(둘째.아이디);
      await verify('친구 목록에 <두 번째 플레이어> 가 표시된다', await 친구파티줄기다리기(창, '친구', 둘째.아이디), `${둘째.아이디}`);
    });
  });

  await test.case(창에서수락, async () => {
    await test.step('"친구 신청" 창 [수락] 버튼 선택', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 창 = await 친구파티새로열기(game);
      if ((await 창.친구줄찾기(둘째.아이디)) !== null) {
        await 창.친구삭제(둘째.아이디);
        await 친구파티줄남은글(창, '친구', 둘째.아이디);
      }
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await verify('두 번째 플레이어 친구 신청 받은 상태', await 친구파티줄기다리기(창, '받은 친구 신청', 둘째.아이디), 둘째.아이디, { blocker: true });
      await (await 초대창.뜰때까지(game, '친구 신청')).수락();
      const 새창 = await 친구파티새로열기(game);
      await verify('내 친구 목록에 <두 번째 플레이어> 가 표시된다', await 친구파티줄기다리기(새창, '친구', 둘째.아이디), `${둘째.아이디}`);
    });
  });
});
