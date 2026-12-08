import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 던전다시들어가기, 전리품고정풀기 } from './helpers/dungeon.helper.js';
import { GM보스처치, GM순간이동, GM읽기, GM전리품, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 불꽃의검하나 = defineCase({
  tcId: 'BRMO-FN-REWARD-007',
  name: '보스 방 전리품 불꽃의 검 고정 상태 보스 임프 처치 시 가방에 [불꽃의 검] 이 1개 늘어난다',
  platforms: ['android'],
  precondition: ['보스 방 · 전리품 불꽃의 검 고정 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 전설안늘기 = defineCase({
  tcId: 'BRMO-FN-REWARD-008',
  name: '보스 방 전리품 보스의 왕관 조각 고정 상태 보스 임프 처치 후 가방 진입 시 가방에 전설 장비가 늘어나지 않는다',
  platforms: ['android'],
  precondition: ['보스 방 · 전리품 보스의 왕관 조각 고정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 왕관조각하나 = defineCase({
  tcId: 'BRMO-FN-REWARD-009',
  name: '보스 방 전리품 왕관 조각 고정 뒤 보스 임프 처치 시 가방에 [보스의 왕관 조각] 이 1개 늘어난다',
  platforms: ['android'],
  precondition: ['보스 방 · 전리품 보스의 왕관 조각 고정 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 왕관안늘기 = defineCase({
  tcId: 'BRMO-FN-REWARD-010',
  name: '보스 방 전리품 불꽃의 검 고정 상태 보스 임프 처치 후 왕관 조각 수 대기 시 가방에 [보스의 왕관 조각] 이 늘어나지 않는다',
  platforms: ['android'],
  precondition: ['보스 방 · 전리품 불꽃의 검 고정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-043',
  name: '보스 방에서 전리품을 고정한 채 보스 임프를 처치해 전설 장비 · 왕관 조각이 나오는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [불꽃의검하나, 전설안늘기, 왕관조각하나, 왕관안늘기],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);
  const hud = new HUD부품(game);

  await test.cleanup('전리품 고정 풀기 · 일반 회원 기준 상태로 되돌리기', async () => {
    await 전리품고정풀기(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 던전다시들어가기(game, admin, 0);
  });

  const 고정하고보스방 = async (전리품: string, 셀것: string[]): Promise<{ 고정: string; 앞: number[]; 보스: number }> => {
    await 던전다시들어가기(game, admin, 0);
    await GM전리품(game, 전리품);
    const 고정 = 값꺼내기(await GM읽기(game, 'stat'), '전리품고정') ?? '';
    const 가방 = await 가방창.열기(game);
    const 앞: number[] = [];
    for (const 이름 of 셀것) 앞.push(await 가방.개수(이름));
    await 가방.닫기();
    await GM순간이동(game, 'boss');
    return { 고정, 앞, 보스: (await 화면.적들('ImpBoss')).length };
  };

  const 처치뒤개수 = async (이름: string, 바람: number): Promise<number> => {
    await GM보스처치(game);
    await hud.알림기다리기('보스 처치!', 15_000);
    const 가방 = await 가방창.열기(game);
    return 가방.개수기다리기(이름, 바람, 5_000);
  };

  await test.case(불꽃의검하나, async () => {
    await test.step('보스 임프 처치', async () => {
      const 준비 = await 고정하고보스방('불꽃의 검', ['불꽃의 검']);
      await verify('GM stat 전리품고정이 불꽃의 검으로 표시된다', 준비.고정.includes('불꽃의 검') && 준비.보스 === 1, true, { blocker: true });
      const 앞 = 준비.앞[0] ?? 0;
      await verify('가방에 [불꽃의 검] 이 1개 늘어난다', await 처치뒤개수('불꽃의 검', 앞 + 1), 앞 + 1);
    });
  });

  await test.case(전설안늘기, async () => {
    await test.step('보스 임프 처치 후 가방 진입', async () => {
      const 준비 = await 고정하고보스방('보스의 왕관 조각', ['불꽃의 검', '용비늘 갑옷']);
      await verify('GM stat 전리품고정이 보스의 왕관 조각으로 표시된다', 준비.고정.includes('보스의 왕관 조각') && 준비.보스 === 1, true, { blocker: true });
      const 앞검 = 준비.앞[0] ?? 0;
      const 앞갑옷 = 준비.앞[1] ?? 0;
      const 검 = await 처치뒤개수('불꽃의 검', 앞검 + 1);
      const 갑옷 = await (await 가방창.열기(game)).개수기다리기('용비늘 갑옷', 앞갑옷 + 1, 3_000);
      await verify('가방에 전설 장비가 늘어나지 않는다', 검 + 갑옷, 앞검 + 앞갑옷);
    });
  });

  await test.case(왕관조각하나, async () => {
    await test.step('전리품 왕관 조각 고정 뒤 보스 임프 처치', async () => {
      const 준비 = await 고정하고보스방('보스의 왕관 조각', ['보스의 왕관 조각']);
      await verify('GM stat 전리품고정이 보스의 왕관 조각으로 표시된다', 준비.고정.includes('보스의 왕관 조각') && 준비.보스 === 1, true, { blocker: true });
      const 앞 = 준비.앞[0] ?? 0;
      await verify('가방에 [보스의 왕관 조각] 이 1개 늘어난다', await 처치뒤개수('보스의 왕관 조각', 앞 + 1), 앞 + 1);
    });
  });

  await test.case(왕관안늘기, async () => {
    await test.step('보스 임프 처치 후 왕관 조각 수 대기', async () => {
      const 준비 = await 고정하고보스방('불꽃의 검', ['보스의 왕관 조각']);
      await verify('GM stat 전리품고정이 불꽃의 검으로 표시된다', 준비.고정.includes('불꽃의 검') && 준비.보스 === 1, true, { blocker: true });
      const 앞 = 준비.앞[0] ?? 0;
      await verify('가방에 [보스의 왕관 조각] 이 늘어나지 않는다', await 처치뒤개수('보스의 왕관 조각', 앞 + 1), 앞);
    });
  });
});
