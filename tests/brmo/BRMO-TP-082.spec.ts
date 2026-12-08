import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지, 회색인가 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 캐릭터값넣기, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { type 목록구역, 친구파티창 } from './pages/friend.page.js';
import { 초대창 } from './pages/invite.page.js';

const 접속친구위 = defineCase({
  tcId: 'BRMO-FN-FRIEND-016',
  name: '로비 화면 친구 · 파티 창 진입 시 접속 중인 친구 줄이 위에 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 중 친구 · 접속 안 한 친구 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 접속점색 = defineCase({
  tcId: 'BRMO-FN-FRIEND-017',
  name: '로비 화면 친구 줄 점 영역 진입 시 접속 중 친구 줄에 초록 점, 접속 안 한 친구 줄에 회색 점이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 중 친구 · 접속 안 한 친구 상태'],
  params: null,
  expected: null,
});

const 초록점 = defineCase({
  tcId: 'BRMO-FN-WIN-020',
  name: '로비 화면 접속 중 친구 줄 점 색 영역 진입 시 접속 점이 초록(#80F280)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 중 친구 상태'],
  params: null,
  expected: null,
});

const 친구줄글 = defineCase({
  tcId: 'BRMO-FN-FRIEND-018',
  name: '로비 화면 친구 줄 글 영역 진입 시 친구 줄에 "Lv.1 · 접속 중" 과 "Lv.1 · 오프라인" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 중 친구 · 접속 안 한 친구 상태'],
  params: null,
  expected: null,
});

const 친구2명 = defineCase({
  tcId: 'BRMO-FN-FRIEND-033',
  name: '로비 화면 친구 머리줄 영역 진입 시 친구 머리줄에 "친구 2명" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 2명 상태'],
  params: null,
  expected: null,
});

const 친구줄버튼 = defineCase({
  tcId: 'BRMO-FN-FRIEND-034',
  name: '로비 화면 친구 줄 버튼 영역 진입 시 [파티 초대] 는 접속 중 친구 줄에만, [삭제] 는 모든 친구 줄에 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 중 친구 · 접속 안 한 친구 상태'],
  params: null,
  expected: null,
});

const 이미친구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-021',
  name: '로비 화면 이름 칸에 친구 이름 입력 후 [친구 신청] 선택 시 "이미 친구입니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어와 친구 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 오프라인이미친구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-023',
  name: '로비 화면 이름 칸에 접속 안 한 친구 이름 입력 후 [친구 신청] 선택 시 "이미 친구입니다" 알림 하나만 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 안 한 친구 상태'],
  params: null,
  expected: null,
});

const 오프라인레벨 = defineCase({
  tcId: 'BRMO-FN-GAPI-001',
  name: '로비 화면 70초 대기 후 친구 줄 진입 시 접속 안 한 친구 줄 레벨이 "Lv.5" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 안 한 친구 레벨을 5 로 바꾼 상태'],
  params: null,
  expected: null,
});

const 친구삭제 = defineCase({
  tcId: 'BRMO-FN-FRIEND-014',
  name: '로비 화면 친구 줄 [삭제] 선택 시 양쪽 친구 목록에서 서로 빠진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어와 친구 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-082',
  name: '접속 중인 친구와 접속 안 한 친구가 든 목록을 보고 친구에게 다시 신청해 보고 삭제한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [접속친구위, 접속점색, 초록점, 친구줄글, 친구2명, 친구줄버튼, 이미친구, 오프라인이미친구, 오프라인레벨, 친구삭제],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 친구구역 = async (됐나: (구역: 목록구역) => boolean = (구역) => 구역.친구줄들.length >= 2, 한도ms = 10_000): Promise<목록구역> => (await 친구파티창.열기(game)).구역기다리기(됐나, 한도ms);
  const 줄 = (구역: 목록구역, 이름: string): 목록구역['친구줄들'][number] | undefined => 구역.친구줄들.find((그) => 그.글.includes(이름));
  const 봇친구맺기 = async (이름: string): Promise<void> => {
    await 봇시키기(admin, 이름, `friend_add:${내이름}`);
    const 창 = await 초대창.뜰때까지(game, '친구 신청');
    await 창.수락();
    await 창.닫힐때까지();
    await 친구구역((구역) => 줄(구역, 이름) !== undefined);
  };

  await test.cleanup('봇 끄기 · 두 번째 · 세 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 접속 중 친구와 접속 안 한 친구가 있는 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '세 번째 플레이어');
    await 봇친구맺기(셋째);
    await 봇모두끄기(admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇친구맺기(봇);
  });

  await test.case(접속친구위, async () => {
    await test.step('친구 · 파티 창 진입', async () => {
      const 구역 = await 친구구역();
      await verify('친구 줄이 2건 표시된다', 구역.친구줄들.length, 2, {
        blocker: true,
      });
      await verify('접속 중인 친구 줄이 위에 표시된다', 구역.친구줄들[0]?.글.includes(봇) ?? false, true);
    });
  });

  await test.case(접속점색, async () => {
    await test.step('친구 줄 점 영역 진입', async () => {
      const 구역 = await 친구구역();
      await verify('친구 줄이 2건 표시된다', 구역.친구줄들.length, 2, {
        blocker: true,
      });
      const 초록 = await verify('접속 중 친구 줄에 초록 점이 표시된다', 줄(구역, 봇)?.점색 ?? null, '#80F280');
      const 회색 = await verify('접속 안 한 친구 줄에 회색 점이 표시된다', 회색인가(줄(구역, 셋째)?.점색 ?? null), true);
      await verify('접속 중 친구 줄에 초록 점, 접속 안 한 친구 줄에 회색 점이 표시된다', 초록 && 회색, true);
    });
  });

  await test.case(초록점, async () => {
    await test.step('접속 중 친구 줄 점 색 영역 진입', async () => {
      const 구역 = await 친구구역();
      await verify('접속 중 친구 줄이 표시된다', 줄(구역, 봇) !== undefined, true, { blocker: true });
      await verify('접속 점이 초록(#80F280)으로 표시된다', 줄(구역, 봇)?.점색 ?? null, '#80F280');
    });
  });

  await test.case(친구줄글, async () => {
    await test.step('친구 줄 글 영역 진입', async () => {
      const 구역 = await 친구구역();
      await verify('친구 줄이 2건 표시된다', 구역.친구줄들.length, 2, {
        blocker: true,
      });
      const 온 = await verify('접속 중 친구 줄에 "Lv.1 · 접속 중" 이 표시된다', 줄(구역, 봇)?.글.includes('Lv.1 · 접속 중') ?? false, true);
      const 오프 = await verify('접속 안 한 친구 줄에 "Lv.1 · 오프라인" 이 표시된다', 줄(구역, 셋째)?.글.includes('Lv.1 · 오프라인') ?? false, true);
      await verify('친구 줄에 "Lv.1 · 접속 중" 과 "Lv.1 · 오프라인" 이 표시된다', 온 && 오프, true);
    });
  });

  await test.case(친구2명, async () => {
    await test.step('친구 머리줄 영역 진입', async () => {
      const 구역 = await 친구구역();
      await verify('친구 줄이 2건 표시된다', 구역.친구줄들.length, 2, {
        blocker: true,
      });
      await verify('친구 머리줄에 "친구 2명" 이 표시된다', 구역.친구머리, '친구 2명');
    });
  });

  await test.case(친구줄버튼, async () => {
    await test.step('친구 줄 버튼 영역 진입', async () => {
      const 구역 = await 친구구역();
      await verify('친구 줄이 2건 표시된다', 구역.친구줄들.length, 2, {
        blocker: true,
      });
      const 온 = 줄(구역, 봇);
      const 오프 = 줄(구역, 셋째);
      const 온초대 = await verify('접속 중 친구 줄에 [파티 초대] 가 노출된다', 온?.버튼들.includes('파티 초대') ?? false, true);
      const 오프초대 = await verify('접속 안 한 친구 줄에 [파티 초대] 가 노출되지 않는다', 오프?.버튼들.includes('파티 초대') ?? true, false);
      const 온삭제 = await verify('접속 중 친구 줄에 [삭제] 가 노출된다', 온?.버튼들.includes('삭제') ?? false, true);
      const 오프삭제 = await verify('접속 안 한 친구 줄에 [삭제] 가 노출된다', 오프?.버튼들.includes('삭제') ?? false, true);
      await verify('[파티 초대] 는 접속 중 친구 줄에만, [삭제] 는 모든 친구 줄에 노출된다', 온초대 && 오프초대 && 온삭제 && 오프삭제, true);
    });
  });

  await test.case(이미친구, async () => {
    await test.step('이름 칸에 친구 이름 입력 후 [친구 신청] 선택', async () => {
      await verify('친구 목록에 두 번째 플레이어 줄이 표시된다', 줄(await 친구구역(), 봇) !== undefined, true, { blocker: true });
      await 알림없을때까지(game);
      await (await 친구파티창.열기(game)).친구신청(봇);
      await verify('"이미 친구입니다" 알림이 노출된다', (await hud.알림기다리기('이미 친구입니다', 10_000)) !== null, true);
    });
  });

  await test.case(오프라인이미친구, async () => {
    await test.step('이름 칸에 접속 안 한 친구 이름 입력 후 [친구 신청] 선택', async () => {
      await verify('친구 목록에 세 번째 플레이어 줄이 표시된다', 줄(await 친구구역(), 셋째) !== undefined, true, { blocker: true });
      await 알림없을때까지(game);
      await (await 친구파티창.열기(game)).친구신청(셋째);
      await verify('"이미 친구입니다" 알림 하나만 노출된다', (await hud.알림모으기(5_000)).join(', '), '이미 친구입니다');
    });
  });

  await test.case(오프라인레벨, async () => {
    await test.step('접속 안 한 친구 레벨을 5 로 바꾸기', async () => {
      await 캐릭터값넣기(admin, '세 번째 플레이어', { level: 5 });
      await verify('세 번째 플레이어 레벨이 5 로 표시된다', (await 캐릭터정보(admin, '세 번째 플레이어')).level, 5, { blocker: true });
    });
    await test.step('70초 대기 후 친구 줄 진입', async () => {
      const 구역 = await 친구구역((그) => 줄(그, 셋째)?.글.includes('Lv.5') ?? false, 80_000);
      await verify('접속 안 한 친구 줄 레벨이 "Lv.5" 로 표시된다', 줄(구역, 셋째)?.글.includes('Lv.5') ?? false, true);
    });
  });

  await test.case(친구삭제, async () => {
    await test.step('친구 줄 [삭제] 선택', async () => {
      await verify('친구 목록에 두 번째 플레이어 줄이 표시된다', 줄(await 친구구역(), 봇) !== undefined, true, { blocker: true });
      await (await 친구파티창.열기(game)).친구줄누르기(봇, '삭제');
      const 구역 = await 친구구역((그) => 줄(그, 봇) === undefined);
      const 내쪽 = await verify('내 친구 목록에서 봇이 빠진다', 줄(구역, 봇) === undefined, true);
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      const 봇쪽 = await verify(
        '봇 알림에 "… 님에게 친구 신청을 보냈습니다" 가 노출된다',
        await 봇기록기다리기(admin, 봇, '친구 신청을 보냈습니다', 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
      await verify('양쪽 친구 목록에서 서로 빠진다', 내쪽 && 봇쪽, true);
    });
  });
});
