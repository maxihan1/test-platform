import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 안내창부품 } from './components/popup.component.js';
import { 알림없을때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 친구파티창 } from './pages/friend.page.js';
import { 초대창 } from './pages/invite.page.js';

const 셋친구 = defineCase({
  tcId: 'BRMO-FN-FRIEND-013',
  name: '로비 화면 봇 셋 모두와 친구 맺기 시 친구 목록에 3명이 모두 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 셋 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 삭제조용 = defineCase({
  tcId: 'BRMO-FN-FRIEND-015',
  name: '로비 화면 친구 줄 [삭제] 선택 시 확인 창과 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 3명 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-083',
  name: '친구를 셋으로 늘린 뒤 삭제할 때 확인 창과 알림이 없는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [셋친구, 삭제조용],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 안내창 = new 안내창부품(game);
  const 봇들 = [계정('두 번째 플레이어').아이디, 계정('세 번째 플레이어').아이디, 계정('네 번째 플레이어').아이디];
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;

  await test.cleanup('봇 끄기 · 봇 셋과 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 봇 셋이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
    await 봇켜기(admin, '네 번째 플레이어');
  });

  await test.case(셋친구, async () => {
    await test.step('봇 셋 모두와 친구 맺기', async () => {
      const 접속 = (await 서버상태(admin)).players.filter((p) => 봇들.includes(p.user)).length;
      await verify('봇 셋이 접속 중으로 표시된다', 접속, 3, { blocker: true });
      for (const 봇 of 봇들) {
        await 봇시키기(admin, 봇, `friend_add:${내이름}`);
        const 창 = await 초대창.뜰때까지(game, '친구 신청');
        await 창.수락();
        await 창.닫힐때까지();
      }
      const 구역 = await (await 친구파티창.열기(game)).구역기다리기((그) => 그.친구줄들.length >= 3);
      await verify('친구 목록에 3명이 모두 표시된다', 구역.친구줄들.length, 3);
    });
  });

  await test.case(삭제조용, async () => {
    await test.step('친구 줄 [삭제] 선택', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('친구 줄이 3건 표시된다', (await 창.구역()).친구줄들.length, 3, { blocker: true });
      await 알림없을때까지(game);
      await 창.친구줄누르기(봇들[2] ?? '', '삭제');
      await 창.구역기다리기((그) => 그.친구줄들.length <= 2);
      const 확인창 = await verify('친구 삭제 확인 창이 노출되지 않는다', await 안내창.떴나(), false);
      const 알림 = await verify('친구 삭제 알림이 노출되지 않는다', (await hud.알림모으기(3_000)).length, 0);
      await verify('확인 창과 알림이 노출되지 않는다', 확인창 && 알림, true);
    });
  });
});
