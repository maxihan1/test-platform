import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇끄기, 봇시키기 } from './helpers/game-state.helper.js';
import { 구역줄수최대, 봇과친구, 봇새줄모으기, 봇접속상태, 봇켜두기, 초대창치우기, 친구파티새로열기, 친구파티줄기다리기, 친구파티줄남은글 } from './helpers/social.helper.js';
import { 다시켜고로그인화면, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기, 새알림모으기 } from './helpers/wait.helper.js';

const 같은신청두번 = defineCase({
  tcId: 'BRMO-FN-FRIEND-011',
  name: '로비 봇이 같은 친구 신청을 두 번 보내기 시 "받은 친구 신청"에 <두 번째 플레이어> 줄이 1줄 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
  }),
  expected: null,
});

const 두번째신청창 = defineCase({
  tcId: 'BRMO-FN-FRIEND-012',
  name: '로비 봇이 두 번째 친구 신청 보내기 시 "친구 신청" 창이 다시 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 친구삭제 = defineCase({
  tcId: 'BRMO-FN-FRIEND-014',
  name: '로비 친구 줄 [삭제] 버튼 선택 시 친구 목록에서 <두 번째 플레이어> 가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 이미친구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-023',
  name: '로비 친구인 <두 번째 플레이어> 에게 친구 신청 시 "이미 친구입니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 접속안함신청 = defineCase({
  tcId: 'BRMO-FN-FRIEND-024',
  name: '로비 접속하지 않은 <세 번째 플레이어> 에게 친구 신청 시 "접속 중인 캐릭터에게만 신청할 수 있습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['세 번째 플레이어 접속 안 함 상태'],
  params: null,
  expected: null,
});

const 실패하나만 = defineCase({
  tcId: 'BRMO-FN-FRIEND-025',
  name: '로비 접속하지 않은 친구에게 친구 신청 시 "이미 친구입니다" 문구 하나만 노출된다',
  platforms: ['android'],
  precondition: ['세 번째 플레이어와 친구 · 접속 안 함 상태'],
  params: null,
  expected: null,
});

const 빈칸친구신청 = defineCase({
  tcId: 'BRMO-FN-FRIEND-028',
  name: '로비 이름 칸을 비우고 [친구 신청] 버튼 선택 시 봇 기록에 친구 신청이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 빈칸파티초대 = defineCase({
  tcId: 'BRMO-FN-FRIEND-029',
  name: '로비 이름 칸을 비우고 [파티 초대] 버튼 선택 시 봇 기록에 파티 초대가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 보냄알림 = defineCase({
  tcId: 'BRMO-FN-FRIEND-002',
  name: '로비 친구 신청 보낸 뒤 알림 읽기 시 "<두 번째 플레이어> 님에게 친구 신청을 보냈습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 신청창글 = defineCase({
  tcId: 'BRMO-FN-FRIEND-004',
  name: '로비 봇이 친구 신청한 뒤 창 글 읽기 시 창에 "<두 번째 플레이어> 님이 친구 신청을 했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-086',
  name: '친구 — 로비에서 다른 플레이어와 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [같은신청두번, 두번째신청창, 친구삭제, 이미친구, 접속안함신청, 실패하나만, 빈칸친구신청, 빈칸파티초대, 보냄알림, 신청창글],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 · 세 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째, 셋째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 둘째접속 = async (): Promise<string> => {
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    return 봇접속상태(admin, 둘째.아이디);
  };

  const 친구맞추기 = async (): Promise<string | null> => {
    await 초대창치우기(game, '수락');
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    await 봇과친구(game, admin, 둘째.아이디, 일반.아이디);
    return (await (await 친구파티새로열기(game)).친구줄찾기(둘째.아이디))?.글 ?? null;
  };

  const 셋째끄기 = async (): Promise<string> => {
    if ((await 봇접속상태(admin, 셋째.아이디)) !== '접속 안 함') await 봇끄기(admin, 셋째.아이디);
    return 봇접속상태(admin, 셋째.아이디);
  };

  await test.case(같은신청두번, async () => {
    await test.step('봇이 같은 친구 신청을 두 번 보내기', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 친구파티줄기다리기(창, '받은 친구 신청', 둘째.아이디);
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 초대창.뜰때까지(game, '친구 신청');
      await verify('"받은 친구 신청"에 <두 번째 플레이어> 줄이 1줄 표시된다', await 구역줄수최대(창, '받은 친구 신청', 5), 1);
    });
  });

  await test.case(두번째신청창, async () => {
    await test.step('봇이 두 번째 친구 신청 보내기', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      if (!(await 초대창.떠있나(game))) await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '친구 신청');
      await verify('"친구 신청" 창이 다시 노출된다', await 뜬창.제목(), '친구 신청');
    });
  });

  await test.case(친구삭제, async () => {
    await test.step('친구 줄 [삭제] 버튼 선택', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await 창.친구삭제(둘째.아이디);
      await verify('친구 목록에서 <두 번째 플레이어> 가 노출되지 않는다', (await 친구파티줄남은글(창, '친구', 둘째.아이디)) === null, true);
    });
  });

  await test.case(이미친구, async () => {
    await test.step('친구인 <두 번째 플레이어> 에게 친구 신청', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구신청(둘째.아이디);
      await verify('"이미 친구입니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '이미 친구입니다'), '이미 친구입니다');
    });
  });

  await test.case(접속안함신청, async () => {
    await test.step('접속하지 않은 <세 번째 플레이어> 에게 친구 신청', async () => {
      await verify('세 번째 플레이어 접속 안 함 상태', await 셋째끄기(), '접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구신청(셋째.아이디);
      await verify('"접속 중인 캐릭터에게만 신청할 수 있습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '접속 중인 캐릭터에게만 신청할 수 있습니다'), '접속 중인 캐릭터에게만 신청할 수 있습니다');
    });
  });

  await test.case(실패하나만, async () => {
    await test.step('접속하지 않은 친구에게 친구 신청', async () => {
      await 초대창치우기(game, '수락');
      await 봇켜두기(admin, 셋째.아이디, 셋째.비밀번호);
      await 봇과친구(game, admin, 셋째.아이디, 일반.아이디);
      const 접속 = await 셋째끄기();
      const 친구줄 = await (await 친구파티새로열기(game)).친구줄찾기(셋째.아이디);
      await verify('세 번째 플레이어와 친구 · 접속 안 함 상태', `${친구줄 === null ? '친구 아님' : '친구'} · ${접속}`, '친구 · 접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구신청(셋째.아이디);
      const 뜬글들 = await 새알림모으기(game, 앞알림, 5);
      const 문구 = await verify('"이미 친구입니다" 문구가 노출된다', 뜬글들.join(' / ') || null, '이미 친구입니다');
      const 개수 = await verify('알림이 1개 노출된다', 뜬글들.length, 1);
      await verify('"이미 친구입니다" 문구 하나만 노출된다', 문구 && 개수, true);
    });
  });

  await test.case(빈칸친구신청, async () => {
    await test.step('이름 칸을 비우고 [친구 신청] 버튼 선택', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.친구신청('');
      await verify('봇 기록에 친구 신청이 표시되지 않는다', (await 봇새줄모으기(admin, 둘째.아이디, 앞수, 'invite', 5)).length, 0);
    });
  });

  await test.case(빈칸파티초대, async () => {
    await test.step('이름 칸을 비우고 [파티 초대] 버튼 선택', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.파티초대('');
      await verify('봇 기록에 파티 초대가 표시되지 않는다', (await 봇새줄모으기(admin, 둘째.아이디, 앞수, 'invite', 5)).length, 0);
    });
  });

  await test.case(보냄알림, async () => {
    await test.step('친구 신청 보낸 뒤 알림 읽기', async () => {
      await 초대창치우기(game, '거절');
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      if ((await 창.친구줄찾기(둘째.아이디)) !== null) {
        await 창.친구삭제(둘째.아이디);
        await 친구파티줄남은글(창, '친구', 둘째.아이디);
      }
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구신청(둘째.아이디);
      await verify('"<두 번째 플레이어> 님에게 친구 신청을 보냈습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님에게 친구 신청을 보냈습니다`), `${둘째.아이디} 님에게 친구 신청을 보냈습니다`);
    });
  });

  await test.case(신청창글, async () => {
    await test.step('봇이 친구 신청한 뒤 창 글 읽기', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, `friend_decline:${일반.아이디}`);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '친구 신청');
      await verify('창에 "<두 번째 플레이어> 님이 친구 신청을 했습니다" 문구가 노출된다', await 뜬창.본문(), `${둘째.아이디} 님이 친구 신청을 했습니다`);
    });
  });
});
