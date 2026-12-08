import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇과던전들어가기 } from './helpers/dungeon.helper.js';
import { 봇모두끄기, 봇시키기, 서버상태 } from './helpers/game-state.helper.js';
import { 로그인하기 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 쓰러짐알림 = defineCase({
  tcId: 'BRMO-FN-FAINT-015',
  name: '동료 봇과 던전 입장 상태 봇에게 쓰러지기 GM 명령 입력 시 던전 알림 줄에 "… 님이 쓰러졌습니다!" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['동료 봇과 던전 입장 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-033',
  name: '두 번째 플레이어 봇과 함께 던전에 들어가 봇이 쓰러지면 알림 줄을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [쓰러짐알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);
  let 봇 = '';

  await test.cleanup('켜 둔 봇 끄기', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 두 번째 플레이어 봇과 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    봇 = await 봇과던전들어가기(game, admin, 2, 0);
  });

  await test.case(쓰러짐알림, async () => {
    await test.step('봇에게 쓰러지기 GM 명령 입력', async () => {
      const 상태 = await 서버상태(admin);
      await verify('던전 인원이 2명으로 표시된다', 상태.scene === 'BossRoom' ? 상태.players.length : 0, 2, { blocker: true });
      await 봇시키기(admin, 봇, 'gm:faint');
      await verify('던전 알림 줄에 "… 님이 쓰러졌습니다!" 문구가 노출된다', (await 화면.알림줄기다리기('님이 쓰러졌습니다!', 15_000)) !== null, true);
    });
  });
});
