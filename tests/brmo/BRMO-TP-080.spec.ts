import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇기록수, 초대창수기다리기 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로, 창모두닫기 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 친구파티창 } from './pages/friend.page.js';
import { 초대창 } from './pages/invite.page.js';

const 신청초대창 = defineCase({
  tcId: 'BRMO-FN-FRIEND-003',
  name: '로비 화면 봇에게 친구 신청 시키기 시 [친구 신청] 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 신청문구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-004',
  name: '로비 화면 [친구 신청] 초대 창 진입 시 초대 창에 "… 님이 친구 신청을 했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

const 초대버튼 = defineCase({
  tcId: 'BRMO-FN-INVITE-002',
  name: '로비 화면 초대 창 버튼 영역 진입 시 초대 창에 [수락] · [거절] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 초대 창 노출 상태'],
  params: null,
  expected: null,
});

const 가방위초대 = defineCase({
  tcId: 'BRMO-FN-INVITE-004',
  name: '로비 화면 가방 창을 연 채 봇에게 친구 신청 시키기 시 가방 창이 그대로 노출된 채 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 거절닫힘 = defineCase({
  tcId: 'BRMO-FN-INVITE-003',
  name: '로비 화면 초대 창 [거절] 선택 시 초대 창이 닫힌다',
  platforms: ['android'],
  precondition: ['로비 화면 · 초대 창 노출 상태'],
  params: null,
  expected: null,
});

const 받은신청줄 = defineCase({
  tcId: 'BRMO-FN-FRIEND-005',
  name: '로비 화면 친구 · 파티 창 진입 시 맨 위 "받은 친구 신청" 에 봇 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

const 신청한줄 = defineCase({
  tcId: 'BRMO-FN-FRIEND-011',
  name: '로비 화면 봇에게 같은 친구 신청 2번 시키기 시 "받은 친구 신청" 에 봇 줄이 1줄만 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 · 파티 창 노출 상태'],
  params: null,
  expected: null,
});

const 다시초대창 = defineCase({
  tcId: 'BRMO-FN-FRIEND-012',
  name: '로비 화면 봇에게 같은 친구 신청 한 번 더 시키기 시 [친구 신청] 초대 창이 다시 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-080',
  name: '두 번째 플레이어 봇이 보낸 친구 신청을 초대 창과 받은 신청 줄에서 보고, 거절하거나 같은 신청을 다시 받아 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [신청초대창, 신청문구, 초대버튼, 가방위초대, 거절닫힘, 받은신청줄, 신청한줄, 다시초대창],
});

test(procedure, async ({ game, admin, params }) => {
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 접속중 = async (아이디: string): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디);
  const 신청창떴나 = async (): Promise<boolean> =>
    초대창.뜰때까지(game, '친구 신청').then(
      () => true,
      () => false,
    );
  const 신청모두거절 = async (): Promise<void> => {
    for (let 번 = 0; 번 < 5 && (await 초대창.수(game, '친구 신청')) > 0; 번++) {
      const 창 = await 초대창.뜰때까지(game, '친구 신청');
      await 창.거절();
      await 창.닫힐때까지();
    }
  };

  await test.cleanup('봇 끄기 · 두 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('두 번째 플레이어와 일반 회원을 기준 상태로 되돌린 뒤 봇이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
  });

  await test.case(신청초대창, async () => {
    await test.step('봇에게 친구 신청 시키기', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('[친구 신청] 초대 창이 노출된다', await 신청창떴나(), true);
    });
  });

  await test.case(신청문구, async () => {
    await test.step('문구를 볼 초대 창을 새로 띄우려고 떠 있는 초대 창을 거절한 뒤 봇 친구 신청 받기', async () => {
      await 신청모두거절();
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('받은 [친구 신청] 초대 창이 1개 이상 노출된다', await 신청창떴나(), true, { blocker: true });
    });
    await test.step('[친구 신청] 초대 창 진입', async () => {
      const 창 = await 초대창.뜰때까지(game, '친구 신청');
      await verify('초대 창에 "… 님이 친구 신청을 했습니다" 문구가 노출된다', await 창.문구(), `${봇} 님이 친구 신청을 했습니다`);
    });
  });

  await test.case(초대버튼, async () => {
    await test.step('버튼을 볼 초대 창을 새로 띄우려고 떠 있는 초대 창을 거절한 뒤 봇 친구 신청 받기', async () => {
      await 신청모두거절();
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('받은 [친구 신청] 초대 창이 1개 이상 노출된다', await 신청창떴나(), true, { blocker: true });
    });
    await test.step('초대 창 버튼 영역 진입', async () => {
      const 버튼들 = await (await 초대창.뜰때까지(game, '친구 신청')).버튼들();
      const 수락 = await verify('초대 창에 [수락] 버튼이 노출된다', 버튼들.includes('수락'), true);
      const 거절 = await verify('초대 창에 [거절] 버튼이 노출된다', 버튼들.includes('거절'), true);
      await verify('초대 창에 [수락] · [거절] 버튼이 노출된다', 수락 && 거절, true);
    });
  });

  await test.case(가방위초대, async () => {
    let 가방: 가방창 | null = null;
    await test.step('떠 있는 초대 창 닫은 뒤 가방 창 열기', async () => {
      await 신청모두거절();
      가방 = await 가방창.열기(game);
      await verify('[가방] 창 목록 영역이 노출된다', await 가방.떴나(), true, {
        blocker: true,
      });
    });
    await test.step('가방 창을 연 채 봇에게 친구 신청 시키기', async () => {
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      const 초대 = await 신청창떴나();
      const 그대로 = await verify('가방 창이 그대로 노출된다', (await 가방?.떴나()) ?? false, true);
      const 떴다 = await verify('초대 창이 노출된다', 초대, true);
      await verify('가방 창이 그대로 노출된 채 초대 창이 노출된다', 그대로 && 떴다, true);
    });
  });

  await test.case(거절닫힘, async () => {
    await test.step('가방 창을 닫고 떠 있는 초대 창을 거절한 뒤 봇 친구 신청 받기', async () => {
      await 신청모두거절();
      await 창모두닫기(game);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('받은 [친구 신청] 초대 창이 1개 이상 노출된다', await 신청창떴나(), true, { blocker: true });
    });
    await test.step('초대 창 [거절] 선택', async () => {
      const 창 = await 초대창.뜰때까지(game, '친구 신청');
      await 창.거절();
      await verify('초대 창이 닫힌다', await 창.닫힐때까지(), true);
    });
  });

  await test.case(받은신청줄, async () => {
    await test.step('친구 · 파티 창을 연 뒤 봇 친구 신청 받기', async () => {
      await 신청모두거절();
      await 친구파티창.열기(game);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('받은 [친구 신청] 초대 창이 1개 이상 노출된다', await 신청창떴나(), true, { blocker: true });
    });
    await test.step('친구 · 파티 창 진입', async () => {
      const 창 = await 친구파티창.열기(game);
      const 구역 = await 창.구역기다리기((그) => 그.받은신청줄들.some((줄) => 줄.글.includes(봇)));
      const 맨위 = await verify('"받은 친구 신청" 이 맨 위에 표시된다', (await 창.줄들())[0]?.글.startsWith('받은 친구 신청') ?? false, true);
      const 봇줄 = await verify(
        '"받은 친구 신청" 에 봇 줄이 표시된다',
        구역.받은신청줄들.some((줄) => 줄.글.includes(봇)),
        true,
      );
      await verify('맨 위 "받은 친구 신청" 에 봇 줄이 표시된다', 맨위 && 봇줄, true);
    });
  });

  await test.case(신청한줄, async () => {
    await test.step('봇에게 같은 친구 신청 2번 시키기', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창 목록 영역이 노출된다', await 친구파티창.열렸나(game), true, { blocker: true });
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await 봇기록기다리기(admin, 봇, '친구 신청을 보냈습니다', 앞);
      const 봇줄수 = (구역: Awaited<ReturnType<친구파티창['구역']>>): number => 구역.받은신청줄들.filter((줄) => 줄.글.includes(봇)).length;
      const 구역 = await 창.구역기다리기((그) => 봇줄수(그) >= 2, 3_000);
      await verify('"받은 친구 신청" 에 봇 줄이 1줄만 표시된다', 봇줄수(구역), 1);
    });
  });

  await test.case(다시초대창, async () => {
    await test.step('봇에게 같은 친구 신청 한 번 더 시키기', async () => {
      const 구역 = await (await 친구파티창.열기(game)).구역();
      await verify(
        '"받은 친구 신청" 에 봇 줄이 표시된다',
        구역.받은신청줄들.some((줄) => 줄.글.includes(봇)),
        true,
        { blocker: true },
      );
      const 앞수 = await 초대창.수(game, '친구 신청');
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('[친구 신청] 초대 창이 다시 노출된다', (await 초대창수기다리기(game, '친구 신청', 앞수 + 1)) > 앞수, true);
    });
  });
});
