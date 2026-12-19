import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기 } from './helpers/game-state.helper.js';
import { 봇과친구, 봇새줄, 봇접속상태, 봇켜두기, 초대창치우기, 친구파티새로열기, 친구파티줄기다리기, 친구파티줄남은글 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';

const 친구됨알림 = defineCase({
  tcId: 'BRMO-FN-FRIEND-009',
  name: '로비 친구 신청 수락 후 알림 읽기 시 "<두 번째 플레이어> 님과 친구가 되었습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 친구 신청 받은 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 친구줄글 = defineCase({
  tcId: 'BRMO-FN-FRIEND-020',
  name: '로비 친구 줄 글 읽기 시 친구 줄에 "Lv.1 · 접속 중" 이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 친구머리줄 = defineCase({
  tcId: 'BRMO-FN-FRIEND-032',
  name: '로비 친구 머리줄 읽기 시 친구 머리줄에 "친구 1명" 이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 거절알림 = defineCase({
  tcId: 'BRMO-FN-FRIEND-010',
  name: '로비 친구 신청 후 봇이 거절 시 "<두 번째 플레이어> 님이 친구 신청을 거절했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-087',
  name: '친구 — 로비에서 다른 플레이어와 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [친구됨알림, 친구줄글, 친구머리줄, 거절알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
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

  await test.case(친구됨알림, async () => {
    await test.step('친구 신청 수락 후 알림 읽기', async () => {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 창 = await 친구파티새로열기(game);
      await 봇시키기(admin, 둘째.아이디, `friend_add:${일반.아이디}`);
      await verify('두 번째 플레이어 친구 신청 받은 상태', await 친구파티줄기다리기(창, '받은 친구 신청', 둘째.아이디), 둘째.아이디, { blocker: true });
      const 뜬창 = await 초대창.뜰때까지(game, '친구 신청');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 뜬창.수락();
      await verify('"<두 번째 플레이어> 님과 친구가 되었습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님과 친구가 되었습니다`), `${둘째.아이디} 님과 친구가 되었습니다`);
    });
  });

  await test.case(친구줄글, async () => {
    await test.step('친구 줄 글 읽기', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('친구 줄에 "Lv.1 · 접속 중" 이 표시된다', await 친구파티줄기다리기(창, '친구', 둘째.아이디), 'Lv.1 · 접속 중');
    });
  });

  await test.case(친구머리줄, async () => {
    await test.step('친구 머리줄 읽기', async () => {
      await verify('두 번째 플레이어와 친구 상태', await 친구맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('친구 머리줄에 "친구 1명" 이 표시된다', (await 창.줄목록()).find((줄) => 줄.머리 && 줄.구역 === '친구')?.글 ?? null, '친구 1명');
    });
  });

  await test.case(거절알림, async () => {
    await test.step('친구 신청 후 봇이 거절', async () => {
      await 초대창치우기(game, '수락');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      const 창 = await 친구파티새로열기(game);
      if ((await 창.친구줄찾기(둘째.아이디)) !== null) {
        await 창.친구삭제(둘째.아이디);
        await 친구파티줄남은글(창, '친구', 둘째.아이디);
      }
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.친구신청(둘째.아이디);
      await 봇새줄(admin, 둘째.아이디, 앞수, 'invite');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 둘째.아이디, `friend_decline:${일반.아이디}`);
      await verify('"<두 번째 플레이어> 님이 친구 신청을 거절했습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님이 친구 신청을 거절했습니다`), `${둘째.아이디} 님이 친구 신청을 거절했습니다`);
    });
  });
});
