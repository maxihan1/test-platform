import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로 } from './helpers/scene.helper.js';
import { 친구파티창 } from './pages/friend.page.js';
import { 초대창 } from './pages/invite.page.js';

const 수락양쪽 = defineCase({
  tcId: 'BRMO-FN-FRIEND-007',
  name: '로비 화면 초대 창 [수락] 선택 시 양쪽 친구 목록에 서로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 친구 신청 받은 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 친구됨알림 = defineCase({
  tcId: 'BRMO-FN-FRIEND-009',
  name: '로비 화면 초대 창 [수락] 선택 후 알림 대기 시 "… 님과 친구가 되었습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 친구 신청 받은 상태'],
  params: null,
  expected: null,
});

const 재접속친구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-008',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인해 친구 · 파티 창 진입 시 친구 목록에 봇이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 친구 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-081',
  name: '두 번째 플레이어 봇의 친구 신청을 수락해 알림을 보고 다시 접속해 친구가 남는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [수락양쪽, 친구됨알림, 재접속친구],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 신청창떴나 = async (): Promise<boolean> =>
    초대창.뜰때까지(game, '친구 신청').then(
      () => true,
      () => false,
    );
  const 봇친구인가 = async (): Promise<boolean> => (await (await 친구파티창.열기(game)).구역기다리기((구역) => 구역.친구줄들.some((줄) => 줄.글.includes(봇)))).친구줄들.some((줄) => 줄.글.includes(봇));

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

  await test.case(수락양쪽, async () => {
    await test.step('봇 친구 신청 받기', async () => {
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('받은 [친구 신청] 초대 창이 1개 이상 노출된다', await 신청창떴나(), true, { blocker: true });
    });
    await test.step('초대 창 [수락] 선택', async () => {
      const 창 = await 초대창.뜰때까지(game, '친구 신청');
      await 창.수락();
      await 창.닫힐때까지();
      const 내쪽 = await verify('내 친구 목록에 봇이 표시된다', await 봇친구인가(), true);
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      const 봇쪽 = await verify(
        '봇 알림에 "이미 친구입니다" 가 노출된다',
        await 봇기록기다리기(admin, 봇, '이미 친구입니다', 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
      await verify('양쪽 친구 목록에 서로 표시된다', 내쪽 && 봇쪽, true);
    });
  });

  await test.case(친구됨알림, async () => {
    await test.step('봇과 친구를 끊고 다시 신청 받기', async () => {
      await 친구파티창.열기(game);
      await 봇시키기(admin, 봇, `friend_remove:${내이름}`);
      await (await 친구파티창.열기(game)).구역기다리기((구역) => !구역.친구줄들.some((줄) => 줄.글.includes(봇)));
      await 알림없을때까지(game);
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      await verify('받은 [친구 신청] 초대 창이 1개 이상 노출된다', await 신청창떴나(), true, { blocker: true });
    });
    await test.step('초대 창 [수락] 선택 후 알림 대기', async () => {
      await (await 초대창.뜰때까지(game, '친구 신청')).수락();
      await verify('"… 님과 친구가 되었습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님과 친구가 되었습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(재접속친구, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인해 친구 · 파티 창 진입', async () => {
      await verify('친구 목록에 두 번째 플레이어 줄이 표시된다', await 봇친구인가(), true, { blocker: true });
      await 메인메뉴로(game);
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      await 로비로(game, admin);
      await verify('친구 목록에 봇이 그대로 표시된다', await 봇친구인가(), true);
    });
  });
});
