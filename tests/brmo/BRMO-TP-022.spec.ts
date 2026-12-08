import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { HUD부품 } from './components/hud.component.js';
import { 건제재풀기, 계정정보, 제재걸기, 제재풀기 } from './helpers/game-state.helper.js';
import { 로비로, 메인메뉴로, 안내창닫기, 역할로그인 } from './helpers/scene.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 금지글 = '채팅이 금지된 계정입니다';

const 이십초반영 = defineCase({
  tcId: 'BRMO-FN-SANCT-007',
  name: '로비 화면 채팅 금지 건 직후 20초 대기 후 [채팅] 창에서 "QA mute" 보내기 시 "채팅이 금지된 계정입니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 금지 건 직후 상태'],
  params: null,
  expected: null,
});

const 막힌글 = defineCase({
  tcId: 'BRMO-FN-SANCT-004',
  name: '로비 화면 채팅 금지 반영 상태에서 [채팅] 창에서 "QA mute 2" 보내기 시 채팅 창에 "QA mute 2" 줄이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 금지 반영 상태'],
  params: null,
  expected: null,
});

const 금지사유 = defineCase({
  tcId: 'BRMO-FN-SANCT-005',
  name: '로비 화면 사유 "QA 채팅 금지" 채팅 금지 상태에서 [채팅] 창에서 글 보내기 시 오류 알림에 "채팅이 금지된 계정입니다" 와 "사유: QA 채팅 금지" 가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 사유 "QA 채팅 금지" 채팅 금지 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 해제까지 = defineCase({
  tcId: 'BRMO-FN-SANCT-006',
  name: '끝나는 시각 없는 채팅 금지 중 [채팅] 창에서 글 보내기 시 오류 알림에 "해제할 때까지" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 끝나는 시각 없는 채팅 금지 상태'],
  params: null,
  expected: null,
});

const 해제뒤채팅 = defineCase({
  tcId: 'BRMO-FN-SANCT-008',
  name: '로비 화면 채팅 금지 해제 직후 30초 안에 [채팅] 창에서 "QA unmute" 보내기 시 채팅 창에 "QA unmute" 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 금지 해제 직후 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-022',
  name: '두 번째 플레이어에 채팅 금지를 걸고 채팅을 보내 막히는 것을 본 뒤 해제하고 다시 보낸다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [이십초반영, 막힌글, 금지사유, 해제까지, 해제뒤채팅],
});

test(procedure, async ({ game, admin }) => {
  const hud = new HUD부품(game);
  const 로비에서기 = async (): Promise<void> => {
    await 안내창닫기(game);
    await 역할로그인(game, '두 번째 플레이어');
    await 로비로(game, admin);
  };
  const 금지알림뜰때까지 = async (창: 채팅창, 글: string, 든글: string, 한도ms: number): Promise<string | null> => {
    const 끝 = Date.now() + 한도ms;
    let 알림: string | null = null;
    while (알림 === null && Date.now() < 끝) {
      await 창.글보내기(글);
      알림 = await hud.알림기다리기(든글, 3_000);
    }
    return 알림;
  };
  const 줄뜰때까지 = async (창: 채팅창, 글: string, 한도ms: number): Promise<boolean> => {
    const 끝 = Date.now() + 한도ms;
    let 줄 = null;
    while (줄 === null && Date.now() < 끝) {
      await 창.글보내기(글);
      줄 = await 창.줄기다리기(글, 3_000);
    }
    return 줄 !== null;
  };

  await test.cleanup('두 번째 플레이어 채팅 금지 풀기', async () => {
    await 건제재풀기(admin);
    await 건제재풀기(admin);
  });

  await test.step('두 번째 플레이어 로그인 후 로비 진입', async () => {
    await 메인메뉴로(game);
    await 로비에서기();
  });

  await test.case(이십초반영, async () => {
    await test.step('20초 대기 후 [채팅] 창에서 "QA mute" 보내기', async () => {
      await 로비에서기();
      await 건제재풀기(admin);
      await 건제재풀기(admin);
      await 제재걸기(admin, '두 번째 플레이어', 'CHAT_MUTE');
      await verify('두 번째 플레이어 채팅 금지가 걸린다', (await 계정정보(admin, '두 번째 플레이어')).chatMuted, true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      const 알림 = await 금지알림뜰때까지(창, 'QA mute', 금지글, 20_000);
      await verify('"채팅이 금지된 계정입니다" 오류 알림이 노출된다', 알림 !== null, true);
      await 창.닫기();
    });
  });

  await test.case(막힌글, async () => {
    await test.step('[채팅] 창에서 "QA mute 2" 보내기', async () => {
      await 로비에서기();
      if (!(await 계정정보(admin, '두 번째 플레이어')).chatMuted) await 제재걸기(admin, '두 번째 플레이어', 'CHAT_MUTE');
      await verify('두 번째 플레이어 채팅 금지가 반영된다', (await 계정정보(admin, '두 번째 플레이어')).chatMuted, true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      await 창.글보내기('QA mute 2');
      await verify('채팅 창에 "QA mute 2" 줄이 표시되지 않는다', (await 창.줄기다리기('QA mute 2', 5_000)) === null, true);
      await 창.닫기();
    });
  });

  await test.case(금지사유, async () => {
    await test.step('[채팅] 창에서 글 보내기', async () => {
      await 로비에서기();
      await 건제재풀기(admin);
      await 건제재풀기(admin);
      await 제재걸기(admin, '두 번째 플레이어', 'CHAT_MUTE', undefined, 'QA 채팅 금지');
      await verify('두 번째 플레이어 채팅 금지가 걸린다', (await 계정정보(admin, '두 번째 플레이어')).chatMuted, true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      const 알림 = (await 금지알림뜰때까지(창, 'QA 사유 확인', '사유: QA 채팅 금지', 25_000)) ?? (await hud.알림기다리기(금지글, 3_000)) ?? '';
      const 금지 = await verify('오류 알림에 "채팅이 금지된 계정입니다" 가 노출된다', 알림.includes(금지글), true);
      const 사유 = await verify('오류 알림에 "사유: QA 채팅 금지" 가 노출된다', 알림.includes('사유: QA 채팅 금지'), true);
      await verify('오류 알림에 "채팅이 금지된 계정입니다" 와 "사유: QA 채팅 금지" 가 노출된다', 금지 && 사유, true);
      await 창.닫기();
    });
  });

  await test.case(해제까지, async () => {
    await test.step('끝나는 시각 없는 채팅 금지 중 [채팅] 창에서 글 보내기', async () => {
      await 로비에서기();
      if (!(await 계정정보(admin, '두 번째 플레이어')).chatMuted) await 제재걸기(admin, '두 번째 플레이어', 'CHAT_MUTE');
      await verify('두 번째 플레이어 채팅 금지가 걸려 있다', (await 계정정보(admin, '두 번째 플레이어')).chatMuted, true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      const 알림 = (await 금지알림뜰때까지(창, 'QA 기간 확인', 금지글, 25_000)) ?? '';
      await verify('오류 알림에 "해제할 때까지" 문구가 노출된다', 알림.includes('해제할 때까지'), true);
      await 창.닫기();
    });
  });

  await test.case(해제뒤채팅, async () => {
    await test.step('30초 안에 [채팅] 창에서 "QA unmute" 보내기', async () => {
      await 로비에서기();
      await 건제재풀기(admin);
      await 건제재풀기(admin);
      const 번호 = await 제재걸기(admin, '두 번째 플레이어', 'CHAT_MUTE');
      await 제재풀기(admin, 번호);
      await verify('두 번째 플레이어 채팅 금지가 풀린다', (await 계정정보(admin, '두 번째 플레이어')).chatMuted, false, { blocker: true });
      const 창 = await 채팅창.열기(game);
      await verify('채팅 창에 "QA unmute" 줄이 표시된다', await 줄뜰때까지(창, 'QA unmute', 30_000), true);
      await 창.닫기();
    });
  });
});
