import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  더먹여보기,
  만렙에서먹이기,
  만렙체력줄었나,
  미리보기닫기,
  식물상태,
  튜토리얼마지막웨이브앞으로,
  튜토리얼키우기,
} from './helpers/case-plant.helper.js';
import type { 식물 } from './helpers/stage.helper.js';

const 만렙경계 = defineCase({
  tcId: 'CGP-FN-670',
  name: '식물이 레벨 5 에 이르면 체력이 더 줄지 않는다',
  platforms: ['windows'],
  precondition: ['고기가 넉넉하다', '레벨 5 식물이 있다'],
  techniques: ['경계값 분석'],
  params: z.object({
    목표레벨: z.number().int().min(2).max(5).describe('식물을 키울 레벨 — 2 에서 5 사이이고 5 가 최대 레벨').default(5),
  }),
  expected: z.object({
    필요고기: z.number().describe('레벨 5 까지 키우는 데 드는 고기 5 + 10 + 15 + 25').default(55),
    넘지못할레벨: z.number().describe('식물이 이를 수 없는 레벨').default(6),
  }),
});

const 다큰식물 = defineCase({
  tcId: 'CGP-FN-671',
  name: '다 큰 식물(레벨 5)에 C 를 누르면 고기가 줄지 않는다',
  platforms: ['windows'],
  precondition: ['레벨 5 식물이 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-021',
  name: '레벨 5 식물',
  platforms: ['windows'],
  precondition: [],
  cases: [만렙경계, 다큰식물],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  const 보관: { 큰식물: 식물 | null } = { 큰식물: null };
  const 큰 = (): 식물 => {
    if (보관.큰식물 === null) throw new Error('레벨 5 식물이 없습니다');
    return 보관.큰식물;
  };

  await test.case(만렙경계, async ({ params, expected }) => {
    await test.step('튜토리얼에서 고기가 넉넉한 상태를 준비한다', async () => {
      const 준비 = await 튜토리얼마지막웨이브앞으로(game);
      await verify('고기가 넉넉하다', 준비.됐다 && 준비.고기 >= expected.필요고기, true, { blocker: true });
    });
    await test.step('식물을 레벨 5 까지 키운다', async () => {
      const 키움 = await 튜토리얼키우기(game, params.목표레벨);
      보관.큰식물 = 키움.큰식물;
      await verify('식물이 목표 레벨에 이른다', 키움.레벨 >= params.목표레벨, true, { blocker: true });
      const 잼 = await 만렙체력줄었나(game, 큰(), 10, 0.05);
      await verify('1웨이브가 시작된다', 잼.웨이브옴, true, { blocker: true });
      await verify('식물이 레벨 5 에 이르면 체력이 더 줄지 않는다', 잼.줄음, false);
    });
    await test.step('레벨 5 식물에 고기를 더 먹인다', async () => {
      const 결과 = await 더먹여보기(game, 큰(), 3);
      await verify('레벨 5 식물에 고기를 더 먹여도 레벨 6 이 되지 않는다', 결과.레벨 >= expected.넘지못할레벨, false);
    });
  });

  await test.case(다큰식물, async () => {
    await test.step('레벨 5 식물 옆에서 C 를 눌러 고기를 확인한다', async () => {
      const 상태 = await 식물상태(game, 큰());
      await verify('레벨 5 식물이 있다', (상태?.레벨 ?? 0) >= 5, true, { blocker: true });
      const 결과 = await 만렙에서먹이기(game, 큰());
      await verify('다 큰 식물(레벨 5)에 C 를 누르면 고기가 줄지 않는다', 결과.고기앞 - 결과.고기뒤, 0);
    });
  });
});
