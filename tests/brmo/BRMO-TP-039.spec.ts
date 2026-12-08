import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM모두처치, GM부르기, GM체력, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 흰색 = (색: number[]): boolean => 색[0] === 1 && 색[1] === 1 && 색[2] === 1;
const 빨강 = (색: number[]): boolean => {
  const [r = 0, g = 0, b = 0] = 색;
  return r > 0.2 && r > 2 * Math.max(g, b);
};
const 초록 = (색: number[]): boolean => {
  const [r = 0, g = 0, b = 0] = 색;
  return g > 0.2 && g > 2 * Math.max(r, b);
};

const 임프이름없음 = defineCase({
  tcId: 'BRMO-FN-MONSTER-001',
  name: '던전 화면 임프 영역 진입 시 임프 머리 위에 이름이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 임프 1마리 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 내이름 = defineCase({
  tcId: 'BRMO-FN-DHUD-008',
  name: '던전 화면 내 영웅 머리 위 영역 진입 시 내 영웅 머리 위에 이름이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 피해숫자 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-001',
  name: '던전 화면 [공격] 버튼 선택 시 임프 머리 위에 피해 숫자가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

const 피해숫자흰색 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-003',
  name: '던전 화면 [공격]으로 임프 맞히기 시 임프 머리 위 피해 숫자가 흰색으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

const 숫자노출시간 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-002',
  name: '던전 화면 [공격]으로 임프 맞힌 뒤 숫자 노출 시간 측정 시 머리 위 숫자가 0.9초 동안 노출된 뒤 사라진다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

const 받은피해빨강 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-004',
  name: '던전 화면 임프에게 맞기 시 내 머리 위 피해 숫자가 빨간색으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 내 앞에 임프 1마리 상태'],
  params: null,
  expected: null,
});

const 회복숫자 = defineCase({
  tcId: 'BRMO-FN-DMGNUM-005',
  name: '던전 화면 체력 600 상태 물약 버튼 선택 시 머리 위에 초록색 "+" 회복 숫자가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 600 · 체력 물약 보유 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-039',
  name: '던전에서 임프를 불러내 때리고 맞으며 머리 위 숫자와 이름 표시를 보고 물약으로 회복 숫자를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [임프이름없음, 피해숫자, 피해숫자흰색, 숫자노출시간, 받은피해빨강, 회복숫자, 내이름],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(적 처치로 오른 레벨 · 쓴 물약)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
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

  const 임프고르기 = async (): Promise<boolean> => {
    const 임프 = await 임프하나두기();
    if (임프 === null) return false;
    return 화면.적고르기(임프).then(
      () => true,
      () => false,
    );
  };

  await test.case(임프이름없음, async () => {
    await test.step('임프 영역 진입', async () => {
      await verify('내 앞에 임프가 1마리 노출된다', (await 임프하나두기()) !== null, true, { blocker: true });
      const 이름들 = await 화면.머리위이름들();
      await verify(
        '임프 머리 위에 이름이 노출되지 않는다',
        이름들.some((g) => /imp|임프/i.test(g)),
        false,
      );
    });
  });

  await test.case(피해숫자, async () => {
    await test.step('[공격] 버튼 선택', async () => {
      await verify('임프가 대상으로 골라진다', await 임프고르기(), true, {
        blocker: true,
      });
      await 화면.풀린뒤누르기(0);
      await verify('임프 머리 위에 피해 숫자가 노출된다', (await 화면.숫자기다리기('적피해', 5_000)) !== null, true);
    });
  });

  await test.case(피해숫자흰색, async () => {
    await test.step('[공격]으로 임프 맞히기', async () => {
      await verify('임프가 대상으로 골라진다', await 임프고르기(), true, {
        blocker: true,
      });
      await 화면.풀린뒤누르기(0);
      const 숫자 = await 화면.숫자기다리기('적피해', 5_000);
      await verify('임프 머리 위 피해 숫자가 흰색으로 표시된다', 숫자 !== null && 흰색(숫자.색), true);
    });
  });

  await test.case(숫자노출시간, async () => {
    await test.step('[공격]으로 임프 맞힌 뒤 숫자 노출 시간 측정', async () => {
      await verify('임프가 대상으로 골라진다', await 임프고르기(), true, {
        blocker: true,
      });
      const 앞 = Date.now();
      await 화면.풀린뒤누르기(0);
      const 숫자 = await 화면.숫자기다리기('적피해', 5_000);
      const 봄 = Date.now();
      const 사라짐 =
        숫자 === null
          ? null
          : await 화면.숫자사라질때까지('적피해', 5_000).then(
              (ms) => 봄 + ms,
              () => null,
            );
      const 안이름 = await verify('머리 위 숫자가 0.9초가 되기 전에는 사라지지 않는다', 사라짐 !== null && 사라짐 - 앞 >= 900, true);
      const 안늦음 = await verify('머리 위 숫자가 노출되고 1.2초 안에 사라진다', 사라짐 !== null && 사라짐 - 봄 <= 1_200, true);
      await verify('머리 위 숫자가 0.9초 동안 노출된 뒤 사라진다', 안이름 && 안늦음, true);
    });
  });

  await test.case(받은피해빨강, async () => {
    await test.step('임프에게 맞기', async () => {
      await verify('내 앞에 임프가 1마리 노출된다', (await 임프하나두기()) !== null, true, { blocker: true });
      const 숫자 = await 화면.숫자기다리기('내피해', 20_000);
      await verify('내 머리 위 피해 숫자가 빨간색으로 표시된다', 숫자 !== null && 빨강(숫자.색), true);
    });
  });

  await test.case(회복숫자, async () => {
    await test.step('물약 버튼 선택', async () => {
      await GM모두처치(game);
      await GM체력(game, 600);
      await verify('내 영웅 체력이 600 으로 표시된다', await 화면.체력(), 600, {
        blocker: true,
      });
      await 화면.물약누르기();
      const 숫자 = await 화면.숫자기다리기('회복', 5_000);
      const 더하기 = await verify('회복 숫자가 "+" 로 시작한다', 숫자 !== null && 숫자.글.startsWith('+'), true);
      const 초록색 = await verify('회복 숫자가 초록색으로 표시된다', 숫자 !== null && 초록(숫자.색), true);
      await verify('머리 위에 초록색 "+" 회복 숫자가 노출된다', 더하기 && 초록색, true);
    });
  });

  await test.case(내이름, async () => {
    await test.step('내 영웅 머리 위 영역 진입', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 영웅이름 = await 화면.초상화이름('나');
      await verify('내 영웅 머리 위에 이름이 노출된다', (await 화면.머리위이름들()).includes(영웅이름), true);
    });
  });
});
