import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇끄기, 봇시키기 } from './helpers/game-state.helper.js';
import { 구역줄수, 봇과친구, 봇과파티, 봇새줄, 봇접속상태, 봇줄글, 봇켜두기, 초대본문기다리기, 초대창치우기, 친구파티새로열기, 친구파티줄기다리기, 친구파티줄남은글, 파티나와두기, 파티장이름 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';

const 이름칸초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-001',
  name: '로비 이름 칸에 "<두 번째 플레이어>" 입력 후 [파티 초대] 버튼 선택 시 봇 기록에 파티 초대가 표시된다',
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

const 친구줄초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-002',
  name: '로비 접속 중 친구 줄 [파티 초대] 버튼 선택 시 친구 줄 초대로 봇 기록에 파티 초대가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

const 초대창뜸 = defineCase({
  tcId: 'BRMO-FN-PARTY-004',
  name: '로비 봇이 일반 회원을 파티 초대 시 "파티 초대" 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 첫초대자파티장 = defineCase({
  tcId: 'BRMO-FN-PARTY-006',
  name: '로비 파티 초대 후 봇이 수락 시 파티 목록에서 내 이름 앞에 "★" 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 파티장넘김 = defineCase({
  tcId: 'BRMO-FN-PARTY-008',
  name: '로비 파티장 봇이 파티 나가기 시 내 이름 앞에 "★" 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어가 파티장 · 일반 회원 · 세 번째 플레이어 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 나중초대수락 = defineCase({
  tcId: 'BRMO-FN-PARTY-012',
  name: '로비 두 봇이 차례로 파티 초대한 뒤 [수락] 버튼 선택 시 <세 번째 플레이어> 와 같은 파티로 표시된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어 봇 로비 접속 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 초대창하나 = defineCase({
  tcId: 'BRMO-FN-PARTY-013',
  name: '로비 두 봇이 차례로 파티 초대 시 "파티 초대" 창이 1개만 노출된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 나감알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-014',
  name: '로비 [파티 나가기] 버튼 선택 시 "파티를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  params: null,
  expected: null,
});

const 끊김인원 = defineCase({
  tcId: 'BRMO-FN-PARTY-018',
  name: '로비 세 번째 플레이어 봇 접속 끊기 시 파티 인원이 2명으로 표시된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 네명파티 = defineCase({
  tcId: 'BRMO-FN-PARTY-024',
  name: '로비 네 번째 플레이어 파티 초대 후 수락 시 파티 인원이 4명으로 표시된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어와 파티 상태'],
  techniques: ['경계값 분석'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-090',
  name: '파티 — 로비에서 다른 플레이어와 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [이름칸초대, 친구줄초대, 초대창뜸, 첫초대자파티장, 파티장넘김, 나중초대수락, 초대창하나, 나감알림, 끊김인원, 네명파티],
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

  const 둘째접속 = async (): Promise<string> => {
    await 초대창치우기(game, '거절');
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    return 봇접속상태(admin, 둘째.아이디);
  };

  const 셋파티맞추기 = async (): Promise<number> => {
    await 초대창치우기(game, '거절');
    for (const 봇 of [둘째, 셋째]) {
      await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      await 봇과파티(game, admin, 봇.아이디, 일반.아이디, '나');
    }
    return 구역줄수(await 친구파티새로열기(game), '파티');
  };

  await test.case(이름칸초대, async () => {
    await test.step('이름 칸에 "<두 번째 플레이어>" 입력 후 [파티 초대] 버튼 선택', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.파티초대(둘째.아이디);
      await verify('봇 기록에 파티 초대가 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'invite'), 'From'), 일반.아이디);
    });
  });

  await test.case(친구줄초대, async () => {
    await test.step('접속 중 친구 줄 [파티 초대] 버튼 선택', async () => {
      await 둘째접속();
      await 봇과친구(game, admin, 둘째.아이디, 일반.아이디);
      const 창 = await 친구파티새로열기(game);
      await verify('두 번째 플레이어와 친구 상태', (await 창.친구줄찾기(둘째.아이디))?.글 ?? null, 둘째.아이디, { blocker: true });
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.친구파티초대(둘째.아이디);
      await verify('친구 줄 초대로 봇 기록에 파티 초대가 표시된다', 봇줄글(await 봇새줄(admin, 둘째.아이디, 앞수, 'invite'), 'From'), 일반.아이디);
    });
  });

  await test.case(초대창뜸, async () => {
    await test.step('봇이 일반 회원을 파티 초대', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '파티 초대');
      await verify('"파티 초대" 창이 노출된다', await 뜬창.제목(), '파티 초대');
    });
  });

  await test.case(첫초대자파티장, async () => {
    await test.step('파티 초대 후 봇이 수락', async () => {
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 둘째접속(), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.파티초대(둘째.아이디);
      await 봇새줄(admin, 둘째.아이디, 앞수, 'invite');
      await 봇시키기(admin, 둘째.아이디, `party_accept:${일반.아이디}`);
      const 새창 = await 친구파티새로열기(game);
      await 친구파티줄기다리기(새창, '파티', 둘째.아이디);
      await verify('파티 목록에서 내 이름 앞에 "★" 가 표시된다', await 친구파티줄기다리기(새창, '파티', 일반.아이디), `★ ${일반.아이디}`);
    });
  });

  await test.case(파티장넘김, async () => {
    await test.step('파티장 봇이 파티 나가기', async () => {
      await 초대창치우기(game, '거절');
      await 파티나와두기(game);
      for (const 봇 of [둘째, 셋째]) await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '봇');
      const 앞수 = (await 봇기록(admin, 셋째.아이디)).length;
      await 봇시키기(admin, 둘째.아이디, `party_invite:${셋째.아이디}`);
      await 봇새줄(admin, 셋째.아이디, 앞수, 'invite');
      await 봇시키기(admin, 셋째.아이디, `party_accept:${둘째.아이디}`);
      const 창 = await 친구파티새로열기(game);
      await 친구파티줄기다리기(창, '파티', 셋째.아이디);
      await verify('두 번째 플레이어가 파티장 · 일반 회원 · 세 번째 플레이어 파티 상태', `파티장 ${String(await 파티장이름(창))} · ${String(await 구역줄수(창, '파티'))}명`, `파티장 ${둘째.아이디} · 3명`, { blocker: true });
      await 봇시키기(admin, 둘째.아이디, 'party_leave');
      await 친구파티줄남은글(창, '파티', 둘째.아이디);
      await verify('내 이름 앞에 "★" 가 표시된다', (await 창.파티원줄찾기(일반.아이디))?.글 ?? null, `★ ${일반.아이디}`);
    });
  });

  await test.case(나중초대수락, async () => {
    await test.step('두 봇이 차례로 파티 초대한 뒤 [수락] 버튼 선택', async () => {
      await 초대창치우기(game, '거절');
      await 파티나와두기(game);
      const 접속들: string[] = [];
      for (const 봇 of [둘째, 셋째]) {
        await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
        접속들.push(await 봇접속상태(admin, 봇.아이디));
      }
      await verify('두 · 세 번째 플레이어 봇 로비 접속 상태', 접속들.filter((x) => x === '로비 접속').length, 2, { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      await 초대창.뜰때까지(game, '파티 초대');
      await 봇시키기(admin, 셋째.아이디, `party_invite:${일반.아이디}`);
      await 초대본문기다리기(game, 셋째.아이디);
      await new 초대창(game).수락();
      const 창 = await 친구파티새로열기(game);
      await verify('<세 번째 플레이어> 와 같은 파티로 표시된다', await 친구파티줄기다리기(창, '파티', 셋째.아이디), `${셋째.아이디}`);
    });
  });

  await test.case(초대창하나, async () => {
    await test.step('두 봇이 차례로 파티 초대', async () => {
      await 초대창치우기(game, '거절');
      await 파티나와두기(game);
      const 접속들: string[] = [];
      for (const 봇 of [둘째, 셋째]) {
        await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
        접속들.push(await 봇접속상태(admin, 봇.아이디));
      }
      await verify('두 · 세 번째 플레이어 봇 로비 접속 상태', 접속들.filter((x) => x === '로비 접속').length, 2, { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      const 앞본문 = await (await 초대창.뜰때까지(game, '파티 초대')).본문();
      await 봇시키기(admin, 셋째.아이디, `party_invite:${일반.아이디}`);
      const 뒤본문 = await 바뀔때까지(async () => ((await 초대창.패널수(game)) === 1 ? new 초대창(game).본문() : '초대 창 여러 개'), 앞본문);
      const 하나 = await verify('초대 창이 1개 노출된다', await 초대창.패널수(game), 1);
      const 셋째것 = await verify('남은 초대 창 본문에 <세 번째 플레이어> 가 표시된다', 뒤본문, 셋째.아이디);
      await verify('"파티 초대" 창이 1개만 노출된다', 하나 && 셋째것, true);
    });
  });

  await test.case(나감알림, async () => {
    await test.step('[파티 나가기] 버튼 선택', async () => {
      await 초대창치우기(game, '거절');
      await 파티나와두기(game);
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '나');
      const 창 = await 친구파티새로열기(game);
      await verify('두 번째 플레이어와 파티 상태', (await 창.파티원줄찾기(둘째.아이디))?.글 ?? null, 둘째.아이디, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티나가기();
      await verify('"파티를 떠났습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, '파티를 떠났습니다'), '파티를 떠났습니다');
    });
  });

  await test.case(끊김인원, async () => {
    await test.step('세 번째 플레이어 봇 접속 끊기', async () => {
      await verify('두 · 세 번째 플레이어와 파티 상태', await 셋파티맞추기(), 3, { blocker: true });
      await 봇끄기(admin, 셋째.아이디);
      const 창 = await 친구파티새로열기(game);
      await 친구파티줄남은글(창, '파티', 셋째.아이디);
      await verify('파티 인원이 2명으로 표시된다', await 구역줄수(창, '파티'), 2);
    });
  });

  await test.case(네명파티, async () => {
    await test.step('네 번째 플레이어 파티 초대 후 수락', async () => {
      await verify('두 · 세 번째 플레이어와 파티 상태', await 셋파티맞추기(), 3, { blocker: true });
      await 봇켜두기(admin, 넷째.아이디, 넷째.비밀번호);
      await 봇과파티(game, admin, 넷째.아이디, 일반.아이디, '나');
      const 창 = await 친구파티새로열기(game);
      await verify('파티 인원이 4명으로 표시된다', await 구역줄수(창, '파티'), 4);
    });
  });
});
