import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇기록, 봇끄기, 봇시키기 } from './helpers/game-state.helper.js';
import { 구역줄수, 봇과파티, 봇새줄, 봇접속상태, 봇켜두기, 앞글색, 초대창치우기, 친구파티새로열기, 친구파티줄기다리기, 파티나와두기, 파티머리글, 파티머리기다리기 } from './helpers/social.helper.js';
import { 다시켜고로그인화면, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';

const 파티장별색 = defineCase({
  tcId: 'BRMO-FN-PARTY-007',
  name: '로비 파티 목록 "★" 색 읽기 시 파티장 "★" 가 금색으로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 · 내가 파티장 상태'],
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

const 둘파티 = defineCase({
  tcId: 'BRMO-FN-PARTY-009',
  name: '로비 파티 초대 후 봇이 수락하고 친구 · 파티 창 진입 시 파티 인원이 2명으로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 · 파티 없음 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 해산후파티없음 = defineCase({
  tcId: 'BRMO-FN-PARTY-016',
  name: '로비 봇이 파티 나가기 후 친구 · 파티 창 진입 시 친구 · 파티 창에 "파티 없음" 이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  params: null,
  expected: null,
});

const 해산알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-017',
  name: '로비 봇이 파티 나가기 후 알림 읽기 시 "파티가 해산되었습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  params: null,
  expected: null,
});

const 끊김알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-019',
  name: '로비 세 번째 플레이어 봇 접속 끊은 뒤 알림 읽기 시 접속을 끊은 파티원 안내로 나가기와 같은 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 · 세 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 다시접속파티 = defineCase({
  tcId: 'BRMO-FN-PARTY-020',
  name: '로비 게임을 다시 켜 다시 접속 후 친구 · 파티 창 진입 시 다시 접속한 뒤 "파티 없음" 이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  techniques: ['상태 전이'],
  params: null,
  expected: null,
});

const 파티없음보임 = defineCase({
  tcId: 'BRMO-FN-PARTY-022',
  name: '로비 파티 없이 친구 · 파티 창 진입 시 "파티 없음" 이 표시된다',
  platforms: ['android'],
  precondition: ['파티 없음 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 파티없음안보임 = defineCase({
  tcId: 'BRMO-FN-PARTY-023',
  name: '로비 파티가 있는 채 친구 · 파티 창 진입 시 "파티 없음" 이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  techniques: ['경계값 분석'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 나가기보임 = defineCase({
  tcId: 'BRMO-FN-PARTY-034',
  name: '로비 파티가 있는 채 친구 · 파티 창 버튼 읽기 시 [파티 나가기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 나가기안보임 = defineCase({
  tcId: 'BRMO-FN-PARTY-035',
  name: '로비 파티 없이 친구 · 파티 창 버튼 읽기 시 [파티 나가기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['파티 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-089',
  name: '파티 — 로비에서 다른 플레이어와 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [파티장별색, 둘파티, 해산후파티없음, 해산알림, 끊김알림, 다시접속파티, 파티없음보임, 파티없음안보임, 나가기보임, 나가기안보임],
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

  const 파티맞추기 = async (): Promise<string | null> => {
    await 초대창치우기(game, '거절');
    await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
    await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '나');
    return (await (await 친구파티새로열기(game)).파티원줄찾기(둘째.아이디))?.글 ?? null;
  };

  const 파티없음맞추기 = async (): Promise<string | null> => {
    await 초대창치우기(game, '거절');
    return 파티나와두기(game);
  };

  await test.case(파티장별색, async () => {
    await test.step('파티 목록 "★" 색 읽기', async () => {
      const 둘째줄 = await 파티맞추기();
      const 내줄 = await (await 친구파티새로열기(game)).파티원줄찾기(일반.아이디);
      await verify('두 번째 플레이어와 파티 · 내가 파티장 상태', `${둘째줄 === null ? '파티 없음' : '파티'} · ${내줄?.글.startsWith('★') === true ? '파티장' : '파티원'}`, '파티 · 파티장', { blocker: true });
      await verify('파티장 "★" 가 금색으로 표시된다', 앞글색(내줄?.원문, '★'), '#FFD152');
    });
  });

  await test.case(둘파티, async () => {
    await test.step('파티 초대 후 봇이 수락하고 친구 · 파티 창 진입', async () => {
      const 파티 = await 파티없음맞추기();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 · 파티 없음 상태', `${await 봇접속상태(admin, 둘째.아이디)} · ${파티 ?? '파티 줄 없음'}`, '로비 접속 · 파티 없음', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞수 = (await 봇기록(admin, 둘째.아이디)).length;
      await 창.파티초대(둘째.아이디);
      await 봇새줄(admin, 둘째.아이디, 앞수, 'invite');
      await 봇시키기(admin, 둘째.아이디, `party_accept:${일반.아이디}`);
      const 새창 = await 친구파티새로열기(game);
      await 친구파티줄기다리기(새창, '파티', 둘째.아이디);
      await verify('파티 인원이 2명으로 표시된다', await 구역줄수(새창, '파티'), 2);
    });
  });

  await test.case(해산후파티없음, async () => {
    await test.step('봇이 파티 나가기 후 친구 · 파티 창 진입', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      await 봇시키기(admin, 둘째.아이디, 'party_leave');
      const 창 = await 친구파티새로열기(game);
      await verify('친구 · 파티 창에 "파티 없음" 이 표시된다', await 파티머리기다리기(창, '파티 없음'), '파티 없음');
    });
  });

  await test.case(해산알림, async () => {
    await test.step('봇이 파티 나가기 후 알림 읽기', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇시키기(admin, 둘째.아이디, 'party_leave');
      await verify('"파티가 해산되었습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, '파티가 해산되었습니다'), '파티가 해산되었습니다');
    });
  });

  await test.case(끊김알림, async () => {
    await test.step('세 번째 플레이어 봇 접속 끊은 뒤 알림 읽기', async () => {
      await 파티맞추기();
      await 봇켜두기(admin, 셋째.아이디, 셋째.비밀번호);
      await 봇과파티(game, admin, 셋째.아이디, 일반.아이디, '나');
      const 창 = await 친구파티새로열기(game);
      await verify('두 · 세 번째 플레이어와 파티 상태', await 구역줄수(창, '파티'), 3, { blocker: true });
      const 앞알림 = await new HUD알림(game).알림글들();
      await 봇끄기(admin, 셋째.아이디);
      await verify('접속을 끊은 파티원 안내로 나가기와 같은 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${셋째.아이디} 님이 파티를 떠났습니다`), `${셋째.아이디} 님이 파티를 떠났습니다`);
    });
  });

  await test.case(다시접속파티, async () => {
    await test.step('게임을 다시 켜 다시 접속 후 친구 · 파티 창 진입', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 창 = await 친구파티새로열기(game);
      await verify('다시 접속한 뒤 "파티 없음" 이 표시된다', await 파티머리기다리기(창, '파티 없음'), '파티 없음');
    });
  });

  await test.case(파티없음보임, async () => {
    await test.step('파티 없이 친구 · 파티 창 진입', async () => {
      await verify('파티 없음 상태', await 파티없음맞추기(), '파티 없음', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('"파티 없음" 이 표시된다', await 파티머리글(창), '파티 없음');
    });
  });

  await test.case(파티없음안보임, async () => {
    await test.step('파티가 있는 채 친구 · 파티 창 진입', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('"파티 없음" 이 노출되지 않는다', (await 창.줄들()).includes('파티 없음'), false);
    });
  });

  await test.case(나가기보임, async () => {
    await test.step('파티가 있는 채 친구 · 파티 창 버튼 읽기', async () => {
      await verify('두 번째 플레이어와 파티 상태', await 파티맞추기(), 둘째.아이디, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('[파티 나가기] 버튼이 노출된다', await 창.파티나가기버튼있나(), true);
    });
  });

  await test.case(나가기안보임, async () => {
    await test.step('파티 없이 친구 · 파티 창 버튼 읽기', async () => {
      await verify('파티 없음 상태', await 파티없음맞추기(), '파티 없음', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('[파티 나가기] 버튼이 노출되지 않는다', await 창.파티나가기버튼있나(), false);
    });
  });
});
