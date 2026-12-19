import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇시키기 } from './helpers/game-state.helper.js';
import { 구역줄수, 봇과파티, 봇새줄, 봇접속상태, 봇줄글, 봇켜두기, 초대창치우기, 친구파티새로열기, 친구파티줄남은글, 파티나와두기 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';

const 들어옴알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-010',
  name: '로비 세 번째 플레이어 봇이 파티 초대 수락 시 "<세 번째 플레이어> 님이 파티에 들어왔습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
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

const 초대거절알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-011',
  name: '로비 파티 초대 후 봇이 거절 시 "<두 번째 플레이어> 님이 파티 초대를 거절했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 남은사람알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-015',
  name: '로비 세 번째 플레이어 봇이 파티 나가기 시 "<세 번째 플레이어> 님이 파티를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 이미파티 = defineCase({
  tcId: 'BRMO-FN-PARTY-028',
  name: '로비 다른 파티에 든 <두 번째 플레이어> 파티 초대 시 "<두 번째 플레이어> 님은 이미 파티에 있습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어 봇끼리 파티 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-092',
  name: '파티 — 로비에서 다른 플레이어와 차례로 해 본다 (4)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [들어옴알림, 초대거절알림, 남은사람알림, 이미파티],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');
  const 봇들 = [둘째, 셋째];

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 · 세 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째, 셋째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 파티비우기 = async (): Promise<string | null> => {
    await 초대창치우기(game, '거절');
    const 창 = await 친구파티새로열기(game);
    for (const 봇 of 봇들) {
      if ((await 창.파티원줄찾기(봇.아이디)) !== null) {
        await 봇시키기(admin, 봇.아이디, 'party_leave');
        await 친구파티줄남은글(창, '파티', 봇.아이디);
      }
    }
    return 파티나와두기(game);
  };

  await test.case(들어옴알림, async () => {
    await test.step('세 번째 플레이어 봇이 파티 초대 수락', async () => {
      for (const 봇 of 봇들) await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '나');
      const 창 = await 친구파티새로열기(game);
      await verify('두 번째 플레이어와 파티 상태', (await 창.파티원줄찾기(둘째.아이디))?.글 ?? null, 둘째.아이디, { blocker: true });
      const 앞수 = (await 봇기록(admin, 셋째.아이디)).length;
      await 창.파티초대(셋째.아이디);
      await 봇새줄(admin, 셋째.아이디, 앞수, 'invite');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 셋째.아이디, `party_accept:${일반.아이디}`);
      await verify('"<세 번째 플레이어> 님이 파티에 들어왔습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${셋째.아이디} 님이 파티에 들어왔습니다`), `${셋째.아이디} 님이 파티에 들어왔습니다`);
    });
  });

  await test.case(초대거절알림, async () => {
    await test.step('파티 초대 후 봇이 거절', async () => {
      await 파티비우기();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.파티초대(둘째.아이디);
      await 봇새줄(admin, 둘째.아이디, 앞수, 'invite');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 둘째.아이디, `party_decline:${일반.아이디}`);
      await verify('"<두 번째 플레이어> 님이 파티 초대를 거절했습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님이 파티 초대를 거절했습니다`), `${둘째.아이디} 님이 파티 초대를 거절했습니다`);
    });
  });

  await test.case(남은사람알림, async () => {
    await test.step('세 번째 플레이어 봇이 파티 나가기', async () => {
      await 초대창치우기(game, '거절');
      for (const 봇 of 봇들) {
        await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
        await 봇과파티(game, admin, 봇.아이디, 일반.아이디, '나');
      }
      await verify('두 · 세 번째 플레이어와 파티 상태', await 구역줄수(await 친구파티새로열기(game), '파티'), 3, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 셋째.아이디, 'party_leave');
      await verify('"<세 번째 플레이어> 님이 파티를 떠났습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${셋째.아이디} 님이 파티를 떠났습니다`), `${셋째.아이디} 님이 파티를 떠났습니다`);
    });
  });

  await test.case(이미파티, async () => {
    await test.step('다른 파티에 든 <두 번째 플레이어> 파티 초대', async () => {
      await 파티비우기();
      for (const 봇 of 봇들) await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      const 셋째앞수 = (await 봇기록(admin, 셋째.아이디)).length;
      await 봇시키기(admin, 둘째.아이디, `party_invite:${셋째.아이디}`);
      await 봇새줄(admin, 셋째.아이디, 셋째앞수, 'invite');
      const 둘째앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 봇시키기(admin, 셋째.아이디, `party_accept:${둘째.아이디}`);
      const 들어옴 = await 봇새줄(admin, 둘째.아이디, 둘째앞수, 'toast', 10, (줄) => String(줄.data['Text']).includes(셋째.아이디));
      await verify('두 · 세 번째 플레이어 봇끼리 파티 상태', 봇줄글(들어옴, 'Text'), 셋째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(둘째.아이디);
      await verify('"<두 번째 플레이어> 님은 이미 파티에 있습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님은 이미 파티에 있습니다`), `${둘째.아이디} 님은 이미 파티에 있습니다`);
    });
  });
});
