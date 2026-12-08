import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 적쓰러뜨리기 } from './helpers/control.helper.js';
import { 전리품고정풀기 } from './helpers/dungeon.helper.js';
import { GM모두처치, GM부르기, GM읽기, GM전리품, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 뿔하나 = defineCase({
  tcId: 'BRMO-FN-REWARD-001',
  name: '던전 화면 전리품 임프의 뿔 고정 상태 임프 처치 시 가방에 [임프의 뿔] 이 1개 늘어난다',
  platforms: ['android'],
  precondition: ['던전 화면 · 전리품 임프의 뿔 고정 · 임프 1마리 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 뿔그대로 = defineCase({
  tcId: 'BRMO-FN-REWARD-002',
  name: '던전 화면 전리품 없음 고정 상태 임프 처치 후 가방 진입 시 가방 [임프의 뿔] 수가 변경되지 않는다',
  platforms: ['android'],
  precondition: ['던전 화면 · 전리품 없음 고정 · 임프 1마리 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 물약하나 = defineCase({
  tcId: 'BRMO-FN-REWARD-003',
  name: '던전 화면 전리품 체력 물약 고정 뒤 임프 처치 시 가방에 [체력 물약] 이 1개 늘어난다',
  platforms: ['android'],
  precondition: ['던전 화면 · 전리품 체력 물약 고정 · 임프 1마리 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 물약그대로 = defineCase({
  tcId: 'BRMO-FN-REWARD-004',
  name: '던전 화면 전리품 없음 고정 상태 임프 처치 후 물약 수 대기 시 가방 [체력 물약] 수가 변경되지 않는다',
  platforms: ['android'],
  precondition: ['던전 화면 · 전리품 없음 고정 · 임프 1마리 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 따로나옴 = defineCase({
  tcId: 'BRMO-FN-REWARD-005',
  name: '던전 화면 전리품 고정 없이 임프 처치 시 임프의 뿔과 체력 물약이 따로 나올 수 있다',
  platforms: ['android'],
  precondition: ['던전 화면 · 임프 1마리 상태'],
  held: '보류 — 두 전리품이 한 번에 따로 나오는 상태를 만들 길 없음(GM /gm loot 는 아이템 하나만 고정하고, 시험 주소 · 운영 API · 게임 함수에도 전리품 둘을 정하는 길이 없다. 고정 없이 처치하면 확률이라 정해진 판정이 안 된다)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-042',
  name: '던전에서 전리품을 고정한 채 임프를 처치해 임프의 뿔 · 체력 물약이 나오는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [뿔하나, 뿔그대로, 물약하나, 물약그대로, 따로나옴],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('전리품 고정 풀기 · 일반 회원 기준 상태로 되돌리기', async () => {
    await 전리품고정풀기(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  const 고정하고세기 = async (전리품: string, 셀것: string): Promise<{ 고정: string; 앞: number; 임프: string }> => {
    await GM모두처치(game);
    await GM전리품(game, 전리품);
    const 고정 = 값꺼내기(await GM읽기(game, 'stat'), '전리품고정') ?? '';
    const 가방 = await 가방창.열기(game);
    const 앞 = await 가방.개수(셀것);
    await 가방.닫기();
    await GM부르기(game, 'imp');
    return { 고정, 앞, 임프: (await 화면.적들())[0] ?? '' };
  };

  const 처치뒤개수 = async (임프: string, 셀것: string, 바람: number): Promise<number> => {
    await 적쓰러뜨리기(game, 임프);
    const 가방 = await 가방창.열기(game);
    const 뒤 = await 가방.개수기다리기(셀것, 바람, 10_000);
    await 가방.닫기();
    return 뒤;
  };

  await test.case(뿔하나, async () => {
    await test.step('임프 처치', async () => {
      const 준비 = await 고정하고세기('임프의 뿔', '임프의 뿔');
      await verify('GM stat 전리품고정이 임프의 뿔로 표시된다', 준비.고정.includes('임프의 뿔'), true, { blocker: true });
      await verify('가방에 [임프의 뿔] 이 1개 늘어난다', await 처치뒤개수(준비.임프, '임프의 뿔', 준비.앞 + 1), 준비.앞 + 1);
    });
  });

  await test.case(뿔그대로, async () => {
    await test.step('임프 처치 후 가방 진입', async () => {
      const 준비 = await 고정하고세기('none', '임프의 뿔');
      await verify('GM stat 전리품고정이 없음 고정으로 표시된다', 준비.고정 !== '없음' && 준비.고정 !== '', true, { blocker: true });
      await verify('가방 [임프의 뿔] 수가 변경되지 않는다', await 처치뒤개수(준비.임프, '임프의 뿔', 준비.앞 + 1), 준비.앞);
    });
  });

  await test.case(물약하나, async () => {
    await test.step('전리품 체력 물약 고정 뒤 임프 처치', async () => {
      const 준비 = await 고정하고세기('체력 물약', '체력 물약');
      await verify('GM stat 전리품고정이 체력 물약으로 표시된다', 준비.고정.includes('체력 물약'), true, { blocker: true });
      await verify('가방에 [체력 물약] 이 1개 늘어난다', await 처치뒤개수(준비.임프, '체력 물약', 준비.앞 + 1), 준비.앞 + 1);
    });
  });

  await test.case(물약그대로, async () => {
    await test.step('임프 처치 후 물약 수 대기', async () => {
      const 준비 = await 고정하고세기('none', '체력 물약');
      await verify('GM stat 전리품고정이 없음 고정으로 표시된다', 준비.고정 !== '없음' && 준비.고정 !== '', true, { blocker: true });
      await verify('가방 [체력 물약] 수가 변경되지 않는다', await 처치뒤개수(준비.임프, '체력 물약', 준비.앞 + 1), 준비.앞);
    });
  });

  await test.case(따로나옴, async () => {
    await test.step('전리품 고정 없이 임프 처치', async () => {
      await GM전리품(game, 'off');
      await verify('GM stat 전리품고정이 없음으로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '전리품고정'), '없음', { blocker: true });
      let 따로 = false;
      for (let 번 = 0; 번 < 5 && !따로; 번 += 1) {
        const 가방 = await 가방창.열기(game);
        const 앞뿔 = await 가방.개수('임프의 뿔');
        const 앞물약 = await 가방.개수('체력 물약');
        await 가방.닫기();
        await GM모두처치(game);
        await GM부르기(game, 'imp');
        await 적쓰러뜨리기(game, (await 화면.적들())[0] ?? '');
        const 뒤 = await 가방창.열기(game);
        따로 = (await 뒤.개수('임프의 뿔')) - 앞뿔 !== (await 뒤.개수('체력 물약')) - 앞물약;
        await 뒤.닫기();
      }
      await verify('임프의 뿔과 체력 물약이 따로 나올 수 있다', 따로, true);
    });
  });
});
