import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 레벨2식물만들기, 모서리자리, 미리보기닫기, 자리에서심기, 체력줄어든식물심기, 회수하기 } from './helpers/case-plant.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import type { 식물 } from './helpers/stage.helper.js';

const 막심은회수 = defineCase({
  tcId: 'CGP-FN-741',
  name: '고기 5 로 심은 레벨 1 식물을 바로 회수하면 쓴 고기 5 를 다 돌려받는다',
  platforms: ['windows'],
  precondition: ['고기 5 로 레벨 1 식물을 막 심었다'],
  params: null,
  expected: z.object({
    쓴고기: z.number().describe('레벨 1 식물을 심는 데 쓴 고기').default(5),
  }),
});

const 회수사라짐 = defineCase({
  tcId: 'CGP-FN-666',
  name: '식물에 다가가 회수하면 식물이 사라진다',
  platforms: ['windows'],
  precondition: ['심은 식물이 있다'],
  params: null,
  expected: null,
});

const 레벨2회수 = defineCase({
  tcId: 'CGP-FN-742',
  name: '레벨 2 식물을 회수하면 쓴 고기의 70% 를 돌려받는다',
  platforms: ['windows'],
  precondition: ['레벨 2 식물이 있다'],
  params: null,
  expected: z.object({
    환급비율: z.number().describe('레벨 2 식물을 회수할 때 돌려받는 비율').default(0.7),
    레벨: z.number().describe('회수할 식물의 레벨').default(2),
  }),
});

const 다친식물회수 = defineCase({
  tcId: 'CGP-FN-808',
  name: '체력이 준 식물을 회수하면 식물 표의 회수 고기에 남은 체력 비율을 곱해 올림한 고기를 돌려받는다',
  platforms: ['windows'],
  precondition: ['체력이 준 식물이 있다'],
  params: null,
  expected: z.object({
    회수고기: z.number().describe('레벨 1 식물의 회수 고기(식물 표)').default(5),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-020',
  name: '식물 회수 — 돌려받는 고기',
  platforms: ['windows'],
  precondition: [],
  cases: [막심은회수, 회수사라짐, 레벨2회수, 다친식물회수],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(막심은회수, async ({ expected }) => {
    const 보관: { 식물: 식물 | null } = { 식물: null };
    await test.step('고기 5 로 레벨 1 식물을 막 심은 첫 맵 스테이지를 준비한다', async () => {
      await 판에들어가기(game);
      const 심음 = await 자리에서심기(game, 모서리자리[0]!, 'Sniper');
      보관.식물 = 심음.식물;
      await verify('고기 5 로 레벨 1 식물을 막 심었다', 심음.쓴고기, expected.쓴고기, { blocker: true });
    });
    await test.step('막 심은 레벨 1 식물 옆에서 F 를 누른다', async () => {
      if (보관.식물 === null) throw new Error('방금 심은 식물이 없습니다');
      const 회수 = await 회수하기(game, 보관.식물);
      await verify('고기 5 로 심은 레벨 1 식물을 바로 회수하면 쓴 고기 5 를 다 돌려받는다', 회수.돌려받음, expected.쓴고기);
    });
  });

  await test.case(회수사라짐, async () => {
    const 보관: { 식물: 식물 | null; 사라짐: boolean; 돌려받음: number } = { 식물: null, 사라짐: false, 돌려받음: 0 };
    await test.step('식물을 심어 준비한다', async () => {
      const 심음 = await 자리에서심기(game, 모서리자리[0]!, 'Sniper');
      보관.식물 = 심음.식물;
      await verify('심은 식물이 있다', 심음.식물 !== null, true, { blocker: true });
    });
    await test.step('식물에 다가가 F 로 회수한다', async () => {
      if (보관.식물 === null) throw new Error('심은 식물이 없습니다');
      const 회수 = await 회수하기(game, 보관.식물);
      보관.사라짐 = 회수.사라짐;
      보관.돌려받음 = 회수.돌려받음;
      await verify('식물에 다가가 회수하면 식물이 사라진다', 회수.사라짐, true);
    });
    await test.step('회수 전후 고기를 견준다', async () => {
      await verify('회수한 뒤 사용한 고기 일부를 돌려받는다', 보관.돌려받음 > 0, true);
    });
  });

  await test.case(레벨2회수, async ({ expected }) => {
    const 보관: { 식물: 식물 | null; 쓴고기: number } = { 식물: null, 쓴고기: 0 };
    await test.step('레벨 2 식물을 준비한다', async () => {
      const 만든 = await 레벨2식물만들기(game, 모서리자리[0]!);
      보관.식물 = 만든.식물;
      보관.쓴고기 = 만든.쓴고기;
      await verify('레벨 2 식물이 있다', 만든.레벨, expected.레벨, { blocker: true });
    });
    await test.step('레벨 2 식물 옆에서 F 를 누른다', async () => {
      if (보관.식물 === null) throw new Error('레벨 2 식물이 없습니다');
      const 회수 = await 회수하기(game, 보관.식물);
      await verify('레벨 2 식물을 회수하면 쓴 고기의 70% 를 돌려받는다', 회수.돌려받음, Math.round(보관.쓴고기 * expected.환급비율));
    });
  });

  await test.case(다친식물회수, async ({ expected }) => {
    const 보관: { 식물: 식물 | null } = { 식물: null };
    await test.step('체력이 준 식물을 준비한다', async () => {
      const 심음 = await 체력줄어든식물심기(game, 모서리자리[1]!, 0.85, 90);
      보관.식물 = 심음.식물;
      await verify('체력이 준 식물이 있다', 심음.비율 < 0.9, true, { blocker: true });
    });
    await test.step('체력이 준 식물을 회수한다', async () => {
      if (보관.식물 === null) throw new Error('체력이 준 식물이 없습니다');
      const 회수 = await 회수하기(game, 보관.식물);
      const 기대 = Math.ceil(expected.회수고기 * 회수.체력비 - 1e-9);
      await verify('체력이 준 식물을 회수하면 식물 표의 회수 고기에 남은 체력 비율을 곱해 올림한 고기를 돌려받는다', 회수.돌려받음, 기대);
    });
  });
});
