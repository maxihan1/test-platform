import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 방장면기다리기 } from './helpers/dungeon.helper.js';
import { GM읽기, 값꺼내기, 방로비로, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 로그인하기, 메인메뉴로, 장면 } from './helpers/scene.helper.js';

const 바로던전 = defineCase({
  tcId: 'BRMO-FN-FAINT-011',
  name: '두 번째 플레이어 봇 던전 진행 중 상태 일반 회원으로 로그인 시 로비를 거치지 않고 던전 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진행 중 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 직업정해짐 = defineCase({
  tcId: 'BRMO-FN-FAINT-012',
  name: '두 번째 플레이어 봇 던전 진행 중 상태 일반 회원으로 로그인 후 던전 진입 시 내 영웅이 네 직업 가운데 하나로 정해진다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진행 중 · 고른 영웅 없음 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-036',
  name: '봇이 먼저 던전을 시작한 서버에 로비에서 영웅을 고르지 않고 접속해 바로 던전에 들어가는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 접속 전 상태'],
  cases: [바로던전, 직업정해짐],
});

test(procedure, async ({ game, admin, params }) => {
  await test.cleanup('켜 둔 봇 끄기', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('메인 메뉴로 나간 뒤 두 번째 플레이어 봇 혼자 던전 시작', async () => {
    await 메인메뉴로(game);
    await 방로비로(admin);
    const 봇 = await 봇켜기(admin, '두 번째 플레이어');
    await 봇시키기(admin, 봇, 'seat:0');
    await 봇시키기(admin, 봇, 'ready');
    await 방장면기다리기(admin, 'BossRoom');
  });

  await test.case(바로던전, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await verify('서버 장면이 던전으로 표시된다', (await 서버상태(admin)).scene, 'BossRoom', { blocker: true });
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      await verify('로비를 거치지 않고 던전 화면으로 이동한다', await 장면(game), 'BossRoom');
    });
  });

  await test.case(직업정해짐, async () => {
    await test.step('일반 회원으로 로그인 후 던전 진입', async () => {
      await verify('서버 장면이 던전으로 표시된다', (await 서버상태(admin)).scene, 'BossRoom', { blocker: true });
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      const 직업 = 값꺼내기(await GM읽기(game, 'stat'), '직업') ?? '';
      await verify('내 영웅이 네 직업 가운데 하나로 정해진다', ['탱커', '궁수', '마법사', '도적'].includes(직업), true);
    });
  });
});
