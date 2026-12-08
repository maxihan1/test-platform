import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지, 초대창문구기다리기, 초대창수기다리기 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 친구파티창 } from './pages/friend.page.js';
import { type 초대종류, 초대창 } from './pages/invite.page.js';

const 파티초대창 = defineCase({
  tcId: 'BRMO-FN-PARTY-004',
  name: '로비 화면 봇에게 파티 초대 시키기 시 [파티 초대] 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 파티초대문구 = defineCase({
  tcId: 'BRMO-FN-PARTY-005',
  name: '로비 화면 [파티 초대] 초대 창 진입 시 초대 창에 "… 님이 파티에 초대했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 파티 초대 받은 상태'],
  params: null,
  expected: null,
});

const 새초대창 = defineCase({
  tcId: 'BRMO-FN-PARTY-013',
  name: '로비 화면 세 번째 플레이어 봇에게 파티 초대 시키기 시 앞 초대 창이 닫히고 새 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 파티 초대 창 노출 상태'],
  params: null,
  expected: null,
});

const 파티거절알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-011',
  name: '로비 화면 봇에게 초대 거절 시키기 시 "… 님이 파티 초대를 거절했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 내가 봇에게 파티 초대 보낸 상태'],
  params: null,
  expected: null,
});

const 친구줄초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-002',
  name: '로비 화면 접속 중 친구 줄 [파티 초대] 선택 시 봇이 받은 초대에 파티 초대가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇과 친구 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-085',
  name: '두 번째 · 세 번째 플레이어 봇이 차례로 파티 초대를 보내 초대 창과 앞 초대가 사라지는 것을 보고, 거절과 접속 중 친구 줄 초대를 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [파티초대창, 파티초대문구, 새초대창, 파티거절알림, 친구줄초대],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 접속중 = async (아이디: string): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디);
  const 초대떴나 = async (): Promise<boolean> =>
    초대창.뜰때까지(game, '파티 초대').then(
      () => true,
      () => false,
    );
  const 문구창떴나 = async (든글: string, 한도ms?: number): Promise<boolean> =>
    초대창문구기다리기(game, '파티 초대', 든글, 한도ms).then(
      () => true,
      () => false,
    );
  const 초대모두거절 = async (종류: 초대종류): Promise<void> => {
    for (let 번 = 0; 번 < 5 && (await 초대창.수(game, 종류)) > 0; 번++) {
      const 창 = await 초대창.뜰때까지(game, 종류);
      await 창.거절();
      await 창.닫힐때까지();
    }
  };
  const 파티초대받은줄 = async (앞: number): Promise<string> =>
    봇기록기다리기(admin, 봇, '파티에 초대했습니다', 앞).then(
      (줄) => 줄.type,
      () => '없음',
    );

  await test.cleanup('봇 끄기 · 두 번째 · 세 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 두 번째 · 세 번째 플레이어 봇이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
  });

  await test.case(파티초대창, async () => {
    await test.step('봇에게 파티 초대 시키기', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      await 봇시키기(admin, 봇, `party_invite:${내이름}`);
      await verify('[파티 초대] 초대 창이 노출된다', await 초대떴나(), true);
    });
  });

  await test.case(파티초대문구, async () => {
    await test.step('[파티 초대] 초대 창 진입', async () => {
      await verify('받은 [파티 초대] 초대 창이 1개 이상 노출된다', await 초대떴나(), true, { blocker: true });
      const 창 = await 초대창.뜰때까지(game, '파티 초대');
      await verify('초대 창에 "… 님이 파티에 초대했습니다" 문구가 노출된다', await 창.문구(), `${봇} 님이 파티에 초대했습니다`);
    });
  });

  await test.case(새초대창, async () => {
    await test.step('세 번째 플레이어 봇에게 파티 초대 시키기', async () => {
      await verify('두 번째 플레이어 봇의 [파티 초대] 초대 창이 노출된다', await 문구창떴나(봇, 5_000), true, { blocker: true });
      await 봇시키기(admin, 셋째, `party_invite:${내이름}`);
      const 새 = await verify('새 초대 창이 노출된다', await 문구창떴나(셋째), true);
      const 앞닫힘 = await verify('앞 초대 창이 닫힌다', await 초대창수기다리기(game, '파티 초대', 1, 5_000), 1);
      await verify('앞 초대 창이 닫히고 새 초대 창이 노출된다', 새 && 앞닫힘, true);
    });
  });

  await test.case(파티거절알림, async () => {
    await test.step('떠 있는 초대 창을 닫고 봇에게 파티 초대 보내기', async () => {
      await 초대모두거절('파티 초대');
      const 앞 = await 봇기록수(admin, 봇);
      await (await 친구파티창.열기(game)).파티초대(봇);
      await verify('봇 기록에 파티 초대 줄이 표시된다', await 파티초대받은줄(앞), 'invite', { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇에게 초대 거절 시키기', async () => {
      await 봇시키기(admin, 봇, `party_decline:${내이름}`);
      await verify('"… 님이 파티 초대를 거절했습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님이 파티 초대를 거절했습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(친구줄초대, async () => {
    await test.step('두 번째 플레이어 봇과 친구 맺기', async () => {
      await 봇시키기(admin, 봇, `friend_add:${내이름}`);
      const 신청 = await 초대창.뜰때까지(game, '친구 신청');
      await 신청.수락();
      await 신청.닫힐때까지();
      const 구역 = await (await 친구파티창.열기(game)).구역기다리기((그) => 그.친구줄들.some((줄) => 줄.글.includes(봇)));
      await verify(
        '친구 목록에 두 번째 플레이어 줄이 표시된다',
        구역.친구줄들.some((줄) => 줄.글.includes(봇)),
        true,
        { blocker: true },
      );
    });
    await test.step('접속 중 친구 줄 [파티 초대] 선택', async () => {
      const 앞 = await 봇기록수(admin, 봇);
      await (await 친구파티창.열기(game)).친구줄누르기(봇, '파티 초대');
      await verify('봇이 받은 초대에 파티 초대가 표시된다', await 파티초대받은줄(앞), 'invite');
    });
  });
});
