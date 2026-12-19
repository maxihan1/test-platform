import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 계정꺼내기, 기준으로되돌리기, 봇끄기 } from './helpers/game-state.helper.js';
import { 구역줄수, 봇과친구, 봇접속상태, 봇켜두기, 색이름, 앞글색, 초대창치우기, 친구파티새로열기 } from './helpers/social.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 친구파티창 } from './pages/friend-party.page.js';

const 접속친구위 = defineCase({
  tcId: 'BRMO-FN-FRIEND-017',
  name: '로비 친구 · 파티 창 친구 목록 읽기 시 접속 중인 친구가 맨 위에 표시된다',
  platforms: ['android'],
  precondition: ['접속 중 · 오프라인 친구 둘 상태'],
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

const 초록점 = defineCase({
  tcId: 'BRMO-FN-FRIEND-018',
  name: '로비 친구 줄 접속 점 색 읽기 시 접속 중 친구 줄에 초록 #80F280 점이 표시된다',
  platforms: ['android'],
  precondition: ['접속 중 · 오프라인 친구 둘 상태'],
  params: null,
  expected: null,
});

const 회색점 = defineCase({
  tcId: 'BRMO-FN-FRIEND-019',
  name: '로비 오프라인 친구 줄 점 색 읽기 시 오프라인 친구 줄에 회색 점이 표시된다',
  platforms: ['android'],
  precondition: ['접속 중 · 오프라인 친구 둘 상태'],
  params: null,
  expected: null,
});

const 이름칸안내 = defineCase({
  tcId: 'BRMO-FN-FRIEND-027',
  name: '로비 친구 · 파티 창 이름 칸 안내 글 읽기 시 이름 칸 안내 글이 "캐릭터 이름" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 받은신청없음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-031',
  name: '로비 받은 신청 없이 친구 · 파티 창 진입 시 "받은 친구 신청" 이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['받은 친구 신청 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 오프라인초대없음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-033',
  name: '로비 오프라인 친구 줄 버튼 읽기 시 오프라인 친구 줄에 [파티 초대] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['접속 중 · 오프라인 친구 둘 상태'],
  params: null,
  expected: null,
});

const 없는이름 = defineCase({
  tcId: 'BRMO-FN-FRIEND-021',
  name: '로비 없는 이름 "qa_none_x" 로 친구 신청 시 "그런 이름의 캐릭터가 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    없는이름: z.string().min(1).describe('캐릭터가 없는 이름 — 서버에 없는 캐릭터 이름').default('qa_none_x'),
  }),
  expected: null,
});

const 내이름신청 = defineCase({
  tcId: 'BRMO-FN-FRIEND-022',
  name: '로비 내 이름으로 친구 신청 시 "자신에게는 신청할 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 창제목 = defineCase({
  tcId: 'BRMO-FN-FRIEND-026',
  name: '로비 [친구] 메뉴 선택 시 친구 · 파티 창 제목이 "친구 · 파티" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-088',
  name: '친구 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [접속친구위, 초록점, 회색점, 이름칸안내, 받은신청없음, 오프라인초대없음, 없는이름, 내이름신청, 창제목],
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

  const 친구둘맞추기 = async (): Promise<string> => {
    await 초대창치우기(game, '수락');
    await 봇켜두기(admin, 셋째.아이디, 셋째.비밀번호);
    await 봇과친구(game, admin, 셋째.아이디, 일반.아이디);
    if ((await (await 친구파티새로열기(game)).친구줄찾기(둘째.아이디)) === null) {
      await 봇켜두기(admin, 둘째.아이디, 둘째.비밀번호);
      await 봇과친구(game, admin, 둘째.아이디, 일반.아이디);
    }
    if ((await 봇접속상태(admin, 둘째.아이디)) !== '접속 안 함') await 봇끄기(admin, 둘째.아이디);
    const 친구수 = await 구역줄수(await 친구파티새로열기(game), '친구');
    return `친구 ${String(친구수)}명 · ${await 봇접속상태(admin, 셋째.아이디)} · ${await 봇접속상태(admin, 둘째.아이디)}`;
  };

  await test.case(접속친구위, async () => {
    await test.step('친구 · 파티 창 친구 목록 읽기', async () => {
      await verify('접속 중 · 오프라인 친구 둘 상태', await 친구둘맞추기(), '친구 2명 · 로비 접속 · 접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 친구줄 = (await 창.줄목록()).filter((줄) => 줄.구역 === '친구' && !줄.머리);
      await verify('접속 중인 친구가 맨 위에 표시된다', 친구줄[0]?.글 ?? null, `${셋째.아이디}`);
    });
  });

  await test.case(초록점, async () => {
    await test.step('친구 줄 접속 점 색 읽기', async () => {
      await verify('접속 중 · 오프라인 친구 둘 상태', await 친구둘맞추기(), '친구 2명 · 로비 접속 · 접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('접속 중 친구 줄에 초록 #80F280 점이 표시된다', 앞글색((await 창.친구줄찾기(셋째.아이디))?.원문, '●'), '#80F280');
    });
  });

  await test.case(회색점, async () => {
    await test.step('오프라인 친구 줄 점 색 읽기', async () => {
      await verify('접속 중 · 오프라인 친구 둘 상태', await 친구둘맞추기(), '친구 2명 · 로비 접속 · 접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 줄 = await 창.친구줄찾기(둘째.아이디);
      await verify('오프라인 친구 줄에 회색 점이 표시된다', 색이름(앞글색(줄?.원문, '●')), '회색');
    });
  });

  await test.case(이름칸안내, async () => {
    await test.step('친구 · 파티 창 이름 칸 안내 글 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      await verify('이름 칸 안내 글이 "캐릭터 이름" 으로 표시된다', await 창.이름칸안내글(), '캐릭터 이름');
    });
  });

  await test.case(받은신청없음, async () => {
    await test.step('받은 신청 없이 친구 · 파티 창 진입', async () => {
      await 초대창치우기(game, '거절');
      const 창 = await 친구파티새로열기(game);
      await verify('받은 친구 신청 없음 상태', await 구역줄수(창, '받은 친구 신청'), 0, { blocker: true });
      await verify('"받은 친구 신청" 이 노출되지 않는다', (await 창.줄목록()).some((줄) => 줄.머리 && 줄.구역 === '받은 친구 신청'), false);
    });
  });

  await test.case(오프라인초대없음, async () => {
    await test.step('오프라인 친구 줄 버튼 읽기', async () => {
      await verify('접속 중 · 오프라인 친구 둘 상태', await 친구둘맞추기(), '친구 2명 · 로비 접속 · 접속 안 함', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 줄 = await 창.친구줄찾기(둘째.아이디);
      await verify('오프라인 친구 줄에 [파티 초대] 버튼이 노출되지 않는다', 줄 === null ? null : (await 창.줄단추글들(줄.순번)).includes('파티 초대'), false);
    });
  });

  await test.case(없는이름, async ({ params }) => {
    await test.step('없는 이름 "qa_none_x" 로 친구 신청', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구신청(params.없는이름);
      await verify('"그런 이름의 캐릭터가 없습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '그런 이름의 캐릭터가 없습니다'), '그런 이름의 캐릭터가 없습니다');
    });
  });

  await test.case(내이름신청, async () => {
    await test.step('내 이름으로 친구 신청', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 창 = await 친구파티새로열기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 창.친구신청(일반.아이디);
      await verify('"자신에게는 신청할 수 없습니다" 문구가 노출된다', await 새알림기다리기(game, 앞알림, '자신에게는 신청할 수 없습니다'), '자신에게는 신청할 수 없습니다');
    });
  });

  await test.case(창제목, async () => {
    await test.step('[친구] 메뉴 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 창 = await 친구파티창.열기(game);
      await verify('친구 · 파티 창 제목이 "친구 · 파티" 로 표시된다', await 창.제목(), '친구 · 파티');
    });
  });
});
