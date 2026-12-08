import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 친구파티창 } from './pages/friend.page.js';

const 봇받은신청 = defineCase({
  tcId: 'BRMO-FN-FRIEND-001',
  name: '로비 화면 이름 칸에 봇 캐릭터 이름 입력 후 [친구 신청] 선택 시 봇이 받은 초대에 친구 신청이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 신청보냄알림 = defineCase({
  tcId: 'BRMO-FN-FRIEND-002',
  name: '로비 화면 봇 이름으로 [친구 신청] 선택 후 알림 대기 시 "… 님에게 친구 신청을 보냈습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: null,
  expected: null,
});

const 거절알림 = defineCase({
  tcId: 'BRMO-FN-FRIEND-010',
  name: '로비 화면 봇에게 신청 거절 시키기 시 "… 님이 친구 신청을 거절했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇에게 친구 신청 보낸 상태'],
  params: null,
  expected: null,
});

const 없는이름 = defineCase({
  tcId: 'BRMO-FN-FRIEND-019',
  name: '로비 화면 이름 칸에 "qa_nobody_9" 입력 후 [친구 신청] 선택 시 "그런 이름의 캐릭터가 없습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 · 파티 창 노출 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 자기이름 = defineCase({
  tcId: 'BRMO-FN-FRIEND-020',
  name: '로비 화면 이름 칸에 내 캐릭터 이름 입력 후 [친구 신청] 선택 시 "자신에게는 신청할 수 없습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 · 파티 창 노출 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 접속안함 = defineCase({
  tcId: 'BRMO-FN-FRIEND-022',
  name: '로비 화면 이름 칸에 세 번째 플레이어 캐릭터 이름 입력 후 [친구 신청] 선택 시 "접속 중인 캐릭터에게만 신청할 수 있습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 세 번째 플레이어 접속 안 함 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-079',
  name: '접속한 두 번째 플레이어 봇에게 친구 신청을 보내 알림을 보고, 잘못된 이름 · 자기 이름 · 접속 안 한 이름으로 신청해 실패 문구를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [봇받은신청, 신청보냄알림, 거절알림, 없는이름, 자기이름, 접속안함],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 접속중 = async (아이디: string): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디);

  await test.cleanup('봇 끄기 · 두 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('두 번째 플레이어 봇이 접속한 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
  });

  await test.case(봇받은신청, async () => {
    await test.step('이름 칸에 봇 캐릭터 이름 입력 후 [친구 신청] 선택', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      const 앞 = await 봇기록수(admin, 봇);
      await (await 친구파티창.열기(game)).친구신청(봇);
      const 종류 = await 봇기록기다리기(admin, 봇, '친구 신청을 했습니다', 앞).then(
        (줄) => 줄.type,
        () => '없음',
      );
      await verify('봇이 받은 초대에 친구 신청이 표시된다', 종류, 'invite');
    });
  });

  await test.case(신청보냄알림, async () => {
    await test.step('앞 친구 신청을 봇이 거절', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      await 봇시키기(admin, 봇, `friend_decline:${내이름}`);
      await 알림없을때까지(game);
    });
    await test.step('봇 이름으로 [친구 신청] 선택 후 알림 대기', async () => {
      await (await 친구파티창.열기(game)).친구신청(봇);
      await verify('"… 님에게 친구 신청을 보냈습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님에게 친구 신청을 보냈습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(거절알림, async () => {
    await test.step('봇에게 친구 신청 보낸 상태 확인', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇에게 신청 거절 시키기', async () => {
      await 봇시키기(admin, 봇, `friend_decline:${내이름}`);
      await verify('"… 님이 친구 신청을 거절했습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님이 친구 신청을 거절했습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(없는이름, async () => {
    await test.step('이름 칸에 "qa_nobody_9" 입력 후 [친구 신청] 선택', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창 목록 영역이 노출된다', await 친구파티창.열렸나(game), true, { blocker: true });
      await 창.친구신청('qa_nobody_9');
      await verify('"그런 이름의 캐릭터가 없습니다" 알림이 노출된다', (await hud.알림기다리기('그런 이름의 캐릭터가 없습니다', 10_000)) !== null, true);
    });
  });

  await test.case(자기이름, async () => {
    await test.step('이름 칸에 내 캐릭터 이름 입력 후 [친구 신청] 선택', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창 목록 영역이 노출된다', await 친구파티창.열렸나(game), true, { blocker: true });
      await 창.친구신청(내이름);
      await verify('"자신에게는 신청할 수 없습니다" 알림이 노출된다', (await hud.알림기다리기('자신에게는 신청할 수 없습니다', 10_000)) !== null, true);
    });
  });

  await test.case(접속안함, async () => {
    await test.step('이름 칸에 세 번째 플레이어 캐릭터 이름 입력 후 [친구 신청] 선택', async () => {
      await verify('세 번째 플레이어가 접속 안 함으로 표시된다', await 접속중(셋째), false, { blocker: true });
      await (await 친구파티창.열기(game)).친구신청(셋째);
      await verify('"접속 중인 캐릭터에게만 신청할 수 있습니다" 알림이 노출된다', (await hud.알림기다리기('접속 중인 캐릭터에게만 신청할 수 있습니다', 10_000)) !== null, true);
    });
  });
});
