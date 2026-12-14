import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림, 초대창 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇끄기, 봇시키기 } from './helpers/game-state.helper.js';
import { 구역줄수, 봇과파티, 봇접속상태, 봇켜두기, 초대본문기다리기, 초대창치우기, 친구파티새로열기, 친구파티줄기다리기, 친구파티줄남은글, 파티나와두기, 파티머리글 } from './helpers/social.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기, 새알림모으기 } from './helpers/wait.helper.js';

const 가득초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-025',
  name: '로비 네 명 파티에서 "qa_none_x" 파티 초대 시 "파티는 최대 4명입니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['네 명 파티 상태'],
  techniques: ['경계값 분석'],
  elements: ['state:파티=있음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player3Id: z.string().describe('세 번째 플레이어 아이디').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player3Password: z.string().describe('세 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '세 번째 플레이어' }),
    player4Id: z.string().describe('네 번째 플레이어 아이디').optional().meta({ secret: true, account: '네 번째 플레이어' }),
    player4Password: z.string().describe('네 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '네 번째 플레이어' }),
    초대할이름: z.string().min(1).describe('다섯 번째로 초대할 캐릭터 이름 — 파티에 없는 이름').default('qa_none_x'),
  }),
  expected: null,
});

const 접속안함초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-026',
  name: '로비 접속하지 않은 <세 번째 플레이어> 파티 초대 시 "접속 중인 캐릭터만 초대할 수 있습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['세 번째 플레이어 접속 안 함 상태'],
  params: null,
  expected: null,
});

const 초대자나감 = defineCase({
  tcId: 'BRMO-FN-PARTY-029',
  name: '로비 초대한 봇이 접속을 끊은 뒤 [수락] 버튼 선택 시 "초대한 사람이 나갔습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 파티 초대 받은 상태'],
  params: null,
  expected: null,
});

const 내이름가득 = defineCase({
  tcId: 'BRMO-FN-PARTY-031',
  name: '로비 네 명 파티에서 내 이름으로 파티 초대 시 "파티는 최대 4명입니다" 문구 하나만 노출된다',
  platforms: ['android'],
  precondition: ['네 명 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 가득먼저 = defineCase({
  tcId: 'BRMO-FN-PARTY-032',
  name: '로비 네 명 파티에서 접속하지 않은 이름으로 파티 초대 시 "파티는 최대 4명입니다" 문구가 먼저 노출된다',
  platforms: ['android'],
  precondition: ['네 명 파티 상태'],
  elements: ['state:파티=있음'],
  params: z.object({
    접속안한이름: z.string().min(1).describe('접속하지 않은 캐릭터 이름').default('qa_none_x'),
  }),
  expected: null,
});

const 초대보냄알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-003',
  name: '로비 파티 초대 보낸 뒤 알림 읽기 시 "<두 번째 플레이어> 님을 파티에 초대했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 초대창글 = defineCase({
  tcId: 'BRMO-FN-PARTY-005',
  name: '로비 봇이 파티 초대한 뒤 창 글 읽기 시 창에 "<두 번째 플레이어> 님이 파티에 초대했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 파티머리 = defineCase({
  tcId: 'BRMO-FN-PARTY-021',
  name: '로비 친구 · 파티 창 파티 줄 읽기 시 "파티 2/4 · 경험치 +10%" 가 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

const 파티원줄글 = defineCase({
  tcId: 'BRMO-FN-PARTY-033',
  name: '로비 파티원 줄 읽기 시 파티원 줄에 "★ <일반 회원> Lv.1" 이 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어와 파티 · 내가 파티장 상태'],
  elements: ['state:파티=있음'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-091',
  name: '파티 — 로비에서 다른 플레이어와 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [가득초대, 접속안함초대, 초대자나감, 내이름가득, 가득먼저, 초대보냄알림, 초대창글, 파티머리, 파티원줄글],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 셋째 = 계정꺼내기(params.player3Id, params.player3Password, '세 번째 플레이어');
  const 넷째 = 계정꺼내기(params.player4Id, params.player4Password, '네 번째 플레이어');
  const 봇들 = [둘째, 셋째, 넷째];

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 · 세 · 네 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째, 셋째, 넷째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 네명맞추기 = async (): Promise<number> => {
    await 초대창치우기(game, '거절');
    for (const 봇 of 봇들) {
      await 봇켜두기(admin, 봇.아이디, 봇.비밀번호);
      await 봇과파티(game, admin, 봇.아이디, 일반.아이디, '나');
    }
    return 구역줄수(await 친구파티새로열기(game), '파티');
  };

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

  await test.case(가득초대, async ({ params }) => {
    await test.step('네 명 파티에서 "qa_none_x" 파티 초대', async () => {
      await verify('네 명 파티 상태', await 네명맞추기(), 4, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(params.초대할이름);
      await verify('"파티는 최대 4명입니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '파티는 최대 4명입니다'), '파티는 최대 4명입니다');
    });
  });

  await test.case(접속안함초대, async () => {
    await test.step('접속하지 않은 <세 번째 플레이어> 파티 초대', async () => {
      await 파티비우기();
      if ((await 봇접속상태(admin, 셋째.아이디)) !== '접속 안 함') await 봇끄기(admin, 셋째.아이디);
      await verify('세 번째 플레이어 접속 안 함 상태', await 봇접속상태(admin, 셋째.아이디), '접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(셋째.아이디);
      await verify('"접속 중인 캐릭터만 초대할 수 있습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '접속 중인 캐릭터만 초대할 수 있습니다'), '접속 중인 캐릭터만 초대할 수 있습니다');
    });
  });

  await test.case(초대자나감, async () => {
    await test.step('초대한 봇이 접속을 끊은 뒤 [수락] 버튼 선택', async () => {
      await 파티비우기();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      await 초대창.뜰때까지(game, '파티 초대');
      await verify('두 번째 플레이어 봇 파티 초대 받은 상태', await 초대본문기다리기(game, 둘째.아이디), 둘째.아이디, { blocker: true });
      await 봇끄기(admin, 둘째.아이디);
      const 앞알림 = await new HUD알림(game).알림글들();
      await new 초대창(game).수락();
      await verify('"초대한 사람이 나갔습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '초대한 사람이 나갔습니다'), '초대한 사람이 나갔습니다');
    });
  });

  await test.case(내이름가득, async () => {
    await test.step('네 명 파티에서 내 이름으로 파티 초대', async () => {
      await verify('네 명 파티 상태', await 네명맞추기(), 4, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(일반.아이디);
      const 뜬글들 = await 새알림모으기(game, 앞알림, 5);
      const 문구 = await verify('"파티는 최대 4명입니다" 문구가 노출된다', 뜬글들.join(' / ') || null, '파티는 최대 4명입니다');
      const 개수 = await verify('알림이 1개 노출된다', 뜬글들.length, 1);
      await verify('"파티는 최대 4명입니다" 문구 하나만 노출된다', 문구 && 개수, true);
    });
  });

  await test.case(가득먼저, async ({ params }) => {
    await test.step('네 명 파티에서 접속하지 않은 이름으로 파티 초대', async () => {
      await verify('네 명 파티 상태', await 네명맞추기(), 4, { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(params.접속안한이름);
      const 뜬글들 = await 새알림모으기(game, 앞알림, 5);
      await verify('"파티는 최대 4명입니다" 문구가 먼저 노출된다', 뜬글들[0] ?? null, '파티는 최대 4명입니다');
    });
  });

  await test.case(초대보냄알림, async () => {
    await test.step('파티 초대 보낸 뒤 알림 읽기', async () => {
      await 파티비우기();
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.파티초대(둘째.아이디);
      await verify('"<두 번째 플레이어> 님을 파티에 초대했습니다" 알림이 노출된다', await 새알림기다리기(game, 앞알림, `${둘째.아이디} 님을 파티에 초대했습니다`), `${둘째.아이디} 님을 파티에 초대했습니다`);
    });
  });

  await test.case(초대창글, async () => {
    await test.step('봇이 파티 초대한 뒤 창 글 읽기', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇 로비 접속 상태', await 봇접속상태(admin, 둘째.아이디), '로비 접속', { blocker: true });
      await 봇시키기(admin, 둘째.아이디, `party_invite:${일반.아이디}`);
      const 뜬창 = await 초대창.뜰때까지(game, '파티 초대');
      await verify('창에 "<두 번째 플레이어> 님이 파티에 초대했습니다" 문구가 노출된다', await 뜬창.본문(), `${둘째.아이디} 님이 파티에 초대했습니다`);
    });
  });

  await test.case(파티머리, async () => {
    await test.step('친구 · 파티 창 파티 줄 읽기', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '나');
      const 창 = await 친구파티새로열기(game);
      await verify('두 번째 플레이어와 파티 상태', await 친구파티줄기다리기(창, '파티', 둘째.아이디), 둘째.아이디, { blocker: true });
      await verify('"파티 2/4 · 경험치 +10%" 가 표시된다', await 파티머리글(창), '파티 2/4 · 경험치 +10%');
    });
  });

  await test.case(파티원줄글, async () => {
    await test.step('파티원 줄 읽기', async () => {
      await 초대창치우기(game, '거절');
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇과파티(game, admin, 둘째.아이디, 일반.아이디, '나');
      const 창 = await 친구파티새로열기(game);
      const 내줄 = await 친구파티줄기다리기(창, '파티', 일반.아이디);
      const 둘째줄 = await 창.파티원줄찾기(둘째.아이디);
      await verify('두 번째 플레이어와 파티 · 내가 파티장 상태', `${둘째줄 === null ? '파티 없음' : '파티'} · ${내줄?.startsWith('★') === true ? '파티장' : '파티원'}`, '파티 · 파티장', { blocker: true });
      await verify('파티원 줄에 "★ <일반 회원> Lv.1" 이 표시된다', 내줄, `★ ${일반.아이디} Lv.1`);
    });
  });
});
