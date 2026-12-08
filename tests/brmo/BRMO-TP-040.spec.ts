import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 적쓰러뜨리기 } from './helpers/control.helper.js';
import { GM경험치, GM레벨, GM모두처치, GM부르기, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 처치알림없음 = defineCase({
  tcId: 'BRMO-FN-REWARD-014',
  name: '던전 화면 레벨 1 · 경험치 0 상태 임프 처치 시 임프 처치 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['던전 화면 · 레벨 1 · 경험치 0 · 임프 1마리 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 레벨업알림 = defineCase({
  tcId: 'BRMO-FN-LEVEL-004',
  name: '던전 화면 경험치 95 에서 임프 처치 시 "레벨 업! Lv.2" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 레벨 1 · 경험치 95 · 임프 1마리 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-040',
  name: '레벨 1 로 임프를 잡아 처치 알림이 없는 것을 보고, 경험치 95 에서 다시 잡아 레벨 업 알림을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [처치알림없음, 레벨업알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(레벨 · 경험치 · 골드)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  const 경험치맞추고임프두기 = async (경험치: number): Promise<string> => {
    await GM모두처치(game);
    await GM레벨(game, 1);
    if (경험치 > 0) await GM경험치(game, 경험치);
    const 줄 = await GM읽기(game, 'stat');
    await GM부르기(game, 'imp');
    const 임프 = (await 화면.적들()).length === 1 ? '있음' : '없음';
    return `레벨=${값꺼내기(줄, '레벨') ?? ''} 경험치=${값꺼내기(줄, '경험치') ?? ''} 임프=${임프}`;
  };

  await test.case(처치알림없음, async () => {
    await test.step('임프 처치', async () => {
      await verify('레벨 1 · 경험치 0 · 임프 1마리 상태로 표시된다', await 경험치맞추고임프두기(0), '레벨=1 경험치=0 임프=있음', { blocker: true });
      await 적쓰러뜨리기(game, (await 화면.적들())[0] ?? '');
      const 알림 = await hud.알림모으기(5_000);
      await verify(
        '임프 처치 알림이 노출되지 않는다',
        알림.some((g) => g.includes('처치')),
        false,
      );
    });
  });

  await test.case(레벨업알림, async () => {
    await test.step('경험치 95 에서 임프 처치', async () => {
      await verify('레벨 1 · 경험치 95 · 임프 1마리 상태로 표시된다', await 경험치맞추고임프두기(95), '레벨=1 경험치=95 임프=있음', { blocker: true });
      await 적쓰러뜨리기(game, (await 화면.적들())[0] ?? '');
      await verify('"레벨 업! Lv.2" 알림이 노출된다', (await hud.알림기다리기('레벨 업! Lv.2', 10_000)) !== null, true);
    });
  });
});
