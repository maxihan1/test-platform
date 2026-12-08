import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 오브젝트쪽으로걷기 } from './helpers/control.helper.js';
import { GM모두처치, GM부르기, GM읽기, 값꺼내기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 항아리쪽이동 = defineCase({
  tcId: 'BRMO-FN-CTRL-002',
  name: '던전 화면 항아리에 손가락 올림 시 내 영웅이 항아리 쪽으로 이동한다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 항아리 1개 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 임프고르기 = defineCase({
  tcId: 'BRMO-FN-CTRL-001',
  smoke: true,
  name: '던전 화면 임프 선택 시 임프가 내 영웅의 대상으로 골라진다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 임프 1마리 상태'],
  params: null,
  expected: null,
});

const 내초상화고르기 = defineCase({
  tcId: 'BRMO-FN-DHUD-002',
  name: '던전 화면 왼쪽 위 내 초상화 선택 시 내 영웅이 대상으로 골라져 발밑에 고른 표시가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 대상 없음 상태'],
  params: null,
  expected: null,
});

const 임프기본공격 = defineCase({
  tcId: 'BRMO-FN-CTRL-003',
  name: '던전 화면 휴대폰에서 임프 선택 시 내 영웅이 임프에게 기본 공격을 한다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 임프 1마리 상태'],
  params: null,
  expected: null,
});

const 임프만고르기 = defineCase({
  tcId: 'BRMO-FN-CTRL-012',
  name: '던전 화면 휴대폰에서 임프만 선택 시 임프가 대상으로만 골라지고 기본 공격은 나가지 않는다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 임프 1마리 상태'],
  params: null,
  expected: null,
});

const 공격버튼스킬 = defineCase({
  tcId: 'BRMO-FN-CTRL-004',
  name: '던전 화면 오른쪽 아래 [공격] 버튼 선택 시 내 영웅이 [전투 망치] 스킬을 쓴다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-026',
  name: '던전에서 적과 항아리를 불러내 손가락을 올려 걷고 대상을 고른 뒤 공격 · 스킬 버튼을 써 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [항아리쪽이동, 임프고르기, 내초상화고르기, 임프기본공격, 공격버튼스킬, 임프만고르기],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('치울 것 없음(불러낸 적은 다음 던전 입장 때 사라진다)', async () => {
    await Promise.resolve();
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  const 임프하나두기 = async (): Promise<string | null> => {
    await GM모두처치(game);
    await GM부르기(game, 'imp');
    const 들 = await 화면.적들();
    return 들.length === 1 && 들[0] !== undefined ? 들[0] : null;
  };

  await test.case(항아리쪽이동, async () => {
    await test.step('항아리에 손가락 올림', async () => {
      await GM모두처치(game);
      await GM부르기(game, 'pot');
      const 있음 = await game.waitFor(던전화면.항아리, { timeoutMs: 10_000 }).then(
        () => true,
        () => false,
      );
      await verify('내 앞에 항아리가 1개 노출된다', 있음, true, {
        blocker: true,
      });
      const 처음 = await 화면.자리();
      const 목표 = await 화면.자리(던전화면.항아리);
      const 처음거리 = Math.hypot(처음[0] - 목표[0], 처음[2] - 목표[2]);
      const 결과 = await 오브젝트쪽으로걷기(game, 던전화면.항아리);
      await verify('내 영웅이 항아리 쪽으로 이동한다', 결과.남은거리 < 처음거리, true);
    });
  });

  await test.case(임프고르기, async () => {
    await test.step('임프 선택', async () => {
      const 임프 = await 임프하나두기();
      await verify('내 앞에 임프가 1마리 노출된다', 임프 !== null, true, {
        blocker: true,
      });
      const 골라짐 = await 화면.적고르기(임프 ?? '').then(
        () => true,
        () => false,
      );
      await verify('임프가 내 영웅의 대상으로 골라진다', 골라짐, true);
    });
  });

  await test.case(내초상화고르기, async () => {
    await test.step('왼쪽 위 내 초상화 선택', async () => {
      await GM모두처치(game);
      await verify('고른 표시가 노출되지 않는다', await 화면.고른표시있나(), false, { blocker: true });
      await 화면.초상화누르기('나');
      await verify('내 영웅이 대상으로 골라져 발밑에 고른 표시가 노출된다', await 화면.효과뜰때까지('fx_TargetReticule', 5_000), true);
    });
  });

  await test.case(임프기본공격, async () => {
    await test.step('휴대폰에서 임프 선택', async () => {
      const 임프 = await 임프하나두기();
      await verify('내 앞에 임프가 1마리 노출된다', 임프 !== null, true, {
        blocker: true,
      });
      await 화면.적고르기(임프 ?? '');
      await verify('내 영웅이 임프에게 기본 공격을 한다', (await 화면.숫자기다리기('적피해', 10_000)) !== null, true);
    });
  });

  await test.case(공격버튼스킬, async () => {
    await test.step('오른쪽 아래 [공격] 버튼 선택', async () => {
      const 임프 = await 임프하나두기();
      const 골라짐 = await 화면.적고르기(임프 ?? '').then(
        () => true,
        () => false,
      );
      await verify('임프가 대상으로 골라진다', 골라짐, true, { blocker: true });
      await 화면.풀린뒤누르기(0);
      await verify('내 영웅이 [전투 망치] 스킬을 쓴다', 값꺼내기(await GM읽기(game, 'stat'), '쓴스킬'), '전투 망치');
    });
  });

  await test.case(임프만고르기, async () => {
    await test.step('휴대폰에서 임프만 선택', async () => {
      const 임프 = await 임프하나두기();
      await verify('내 앞에 임프가 1마리 노출된다', 임프 !== null, true, {
        blocker: true,
      });
      const 골라짐 = await verify(
        '임프가 대상으로 골라진다',
        await 화면.적고르기(임프 ?? '').then(
          () => true,
          () => false,
        ),
        true,
      );
      const 안나감 = await verify('기본 공격이 나가지 않는다', (await 화면.숫자기다리기('적피해', 5_000)) === null, true);
      await verify('임프가 대상으로만 골라지고 기본 공격은 나가지 않는다', 골라짐 && 안나감, true);
    });
  });
});
