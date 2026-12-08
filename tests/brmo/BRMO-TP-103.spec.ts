import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 표줄값 } from './helpers/dungeon.helper.js';
import { GM레벨, GM모두처치, GM부르기, GM순간이동, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 임프표 = defineCase({
  tcId: 'BRMO-FN-MONSTER-002',
  name: '던전 화면 GM data monster 명령 입력 후 [임프] 값 읽기 시 [임프] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 던지는임프표 = defineCase({
  tcId: 'BRMO-FN-MONSTER-003',
  name: '던전 화면 GM data monster 명령 입력 후 [던지는 임프] 값 읽기 시 [던지는 임프] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 보스표 = defineCase({
  tcId: 'BRMO-FN-MONSTER-004',
  name: '던전 화면 GM data monster 명령 입력 후 [보스 임프] 값 읽기 시 [보스 임프] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 돌진표 = defineCase({
  tcId: 'BRMO-FN-MONSTER-005',
  name: '던전 화면 GM data monster 명령 입력 후 [보스 임프 짓밟기 돌진] 값 읽기 시 [보스 임프 짓밟기 돌진] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 레벨10임프 = defineCase({
  tcId: 'BRMO-FN-MONSTER-006',
  name: '던전 화면 레벨 1 상태 GM 명령으로 레벨 10 설정 후 임프 불러내기 시 불러낸 임프 체력이 15 로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 레벨 1 상태'],
  params: null,
  expected: null,
});

const 새임프체력 = defineCase({
  tcId: 'BRMO-FN-MONSTER-007',
  name: '던전 화면 임프 모두 처치 상태 임프 1마리 불러내기 시 아무도 안 때린 임프 체력이 15 로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 모두 처치 상태'],
  params: null,
  expected: null,
});

const 새던지는임프체력 = defineCase({
  tcId: 'BRMO-FN-MONSTER-008',
  name: '던전 화면 임프 모두 처치 상태 던지는 임프 1마리 불러내기 시 아무도 안 때린 던지는 임프 체력이 100 으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 모두 처치 상태'],
  params: null,
  expected: null,
});

const 보스체력줄기 = defineCase({
  tcId: 'BRMO-FN-MONSTER-009',
  name: '보스 방 보스 임프 1번 공격 시 보스 임프 체력이 500 에서 줄어든다',
  platforms: ['android'],
  precondition: ['보스 방 · 보스 임프 불러낸 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-103',
  name: '던전에서 GM data monster 로 몬스터 표를 읽고 임프 · 던지는 임프 · 보스 임프를 불러내 맞기 전 체력을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [임프표, 던지는임프표, 보스표, 돌진표, 레벨10임프, 새임프체력, 새던지는임프체력, 보스체력줄기],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(레벨)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  const 몬스터줄 = async (): Promise<string[]> => GM읽기(game, 'data monster');
  const 몬스터체력 = (줄들: string[], 대상: string): number =>
    Number(
      값꺼내기(
        줄들.filter((g) => g.includes(대상)),
        '체력',
      ),
    );

  await test.case(임프표, async () => {
    await test.step('GM data monster 명령 입력 후 [임프] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 줄들 = await 몬스터줄();
      const 값 = 표줄값(줄들, '임프(Imp)', 'ImpBaseAttack');
      const 체력 = await verify('[임프] 체력이 15 로 표시된다', 몬스터체력(줄들, '임프(Imp)'), 15);
      const 피해 = await verify('[임프] 피해가 15 로 표시된다', 값?.값, 15);
      const 사거리 = await verify('[임프] 사거리가 2 로 표시된다', 값?.사거리, 2);
      const 재사용 = await verify('[임프] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[임프] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다', 체력 && 피해 && 사거리 && 재사용, true);
    });
  });

  await test.case(던지는임프표, async () => {
    await test.step('GM data monster 명령 입력 후 [던지는 임프] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 줄들 = await 몬스터줄();
      const 값 = 표줄값(줄들, '던지는 임프(VandalImp)', 'ImpToss');
      const 체력 = await verify('[던지는 임프] 체력이 100 으로 표시된다', 몬스터체력(줄들, '던지는 임프(VandalImp)'), 100);
      const 피해 = await verify('[던지는 임프] 피해가 15 로 표시된다', 값?.값, 15);
      const 사거리 = await verify('[던지는 임프] 사거리가 8 로 표시된다', 값?.사거리, 8);
      const 재사용 = await verify('[던지는 임프] 재사용 대기가 4초로 표시된다', 값?.재사용, 4);
      await verify('[던지는 임프] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다', 체력 && 피해 && 사거리 && 재사용, true);
    });
  });

  await test.case(보스표, async () => {
    await test.step('GM data monster 명령 입력 후 [보스 임프] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 줄들 = await 몬스터줄();
      const 값 = 표줄값(줄들, '보스 임프(ImpBoss)', 'BossImpBaseAttack');
      const 체력 = await verify('[보스 임프] 체력이 500 으로 표시된다', 몬스터체력(줄들, '보스 임프(ImpBoss)'), 500);
      const 피해 = await verify('[보스 임프] 피해가 30 으로 표시된다', 값?.값, 30);
      const 사거리 = await verify('[보스 임프] 사거리가 4.5 로 표시된다', 값?.사거리, 4.5);
      const 재사용 = await verify('[보스 임프] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[보스 임프] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다', 체력 && 피해 && 사거리 && 재사용, true);
    });
  });

  await test.case(돌진표, async () => {
    await test.step('GM data monster 명령 입력 후 [보스 임프 짓밟기 돌진] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 줄들 = await 몬스터줄();
      const 값 = 표줄값(줄들, '보스 임프(ImpBoss)', 'BossImpTrampleAttack');
      const 체력 = await verify('[보스 임프 짓밟기 돌진] 체력이 500 으로 표시된다', 몬스터체력(줄들, '보스 임프(ImpBoss)'), 500);
      const 피해 = await verify('[보스 임프 짓밟기 돌진] 피해가 30 으로 표시된다', 값?.값, 30);
      const 사거리 = await verify('[보스 임프 짓밟기 돌진] 사거리가 15 로 표시된다', 값?.사거리, 15);
      const 재사용 = await verify('[보스 임프 짓밟기 돌진] 재사용 대기가 7.5초로 표시된다', 값?.재사용, 7.5);
      await verify('[보스 임프 짓밟기 돌진] 체력 · 피해 · 사거리 · 재사용 대기가 몬스터 표 값과 같게 표시된다', 체력 && 피해 && 사거리 && 재사용, true);
    });
  });

  await test.case(레벨10임프, async () => {
    await test.step('GM 명령으로 레벨 10 설정 후 임프 불러내기', async () => {
      await GM모두처치(game);
      await GM레벨(game, 1);
      await verify('GM stat 레벨이 1 로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '레벨'), '1', { blocker: true });
      await GM레벨(game, 10);
      await GM부르기(game, 'imp');
      const 임프 = (await 화면.적들())[0] ?? '';
      await verify('불러낸 임프 체력이 15 로 표시된다', await 화면.체력(임프), 15);
    });
  });

  await test.case(새임프체력, async () => {
    await test.step('임프 1마리 불러내기', async () => {
      await GM모두처치(game);
      await verify('임프가 노출되지 않는다', (await 화면.적들()).length, 0, {
        blocker: true,
      });
      await GM부르기(game, 'imp');
      const 임프 = (await 화면.적들())[0] ?? '';
      await verify('아무도 안 때린 임프 체력이 15 로 표시된다', await 화면.체력(임프), 15);
    });
  });

  await test.case(새던지는임프체력, async () => {
    await test.step('던지는 임프 1마리 불러내기', async () => {
      await GM모두처치(game);
      await verify('임프가 노출되지 않는다', (await 화면.적들()).length, 0, {
        blocker: true,
      });
      await GM부르기(game, 'thrower');
      const 임프 = (await 화면.적들('VandalImp'))[0] ?? '';
      await verify('아무도 안 때린 던지는 임프 체력이 100 으로 표시된다', await 화면.체력(임프), 100);
    });
  });

  await test.case(보스체력줄기, async () => {
    await test.step('보스 임프 1번 공격', async () => {
      await GM모두처치(game);
      await GM순간이동(game, 'boss');
      const 보스 = (await 화면.적들('ImpBoss'))[0] ?? '';
      await verify('보스 임프 체력이 500 으로 표시된다', await 화면.체력(보스), 500, { blocker: true });
      await 화면.적고르기(보스);
      await 화면.풀린뒤누르기(0);
      await 화면.숫자기다리기('적피해', 10_000);
      await verify('보스 임프 체력이 500 에서 줄어든다', (await 화면.체력(보스)) < 500, true);
    });
  });
});
