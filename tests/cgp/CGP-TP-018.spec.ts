import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  고기비우기,
  고기없이먹이기,
  기다리기,
  레벨올리기,
  머리위표시,
  모서리자리,
  미리보기닫기,
  먹여보기,
  식물곁서기,
  식물상태,
  식물있을때까지,
  웨이브시작까지,
  자리에서심기,
  체력0까지지켜보기,
  체력줄어드나,
  카운트다운중,
  카운트다운체력,
} from './helpers/case-plant.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import type { 식물 } from './helpers/stage.helper.js';

const 웨이브전체력 = defineCase({
  tcId: 'CGP-FN-798',
  name: '카운트다운 중에 식물을 심으면 카운트다운 동안 식물 체력이 줄지 않는다',
  platforms: ['windows'],
  precondition: ['카운트다운 중에 식물을 하나 심었다'],
  params: z.object({
    허용: z.number().min(0.01).max(0.2).describe('체력이 줄었다고 보는 최소 변화 — 0.01 에서 0.2 사이').default(0.05),
  }),
  expected: null,
});

const 체력줆 = defineCase({
  tcId: 'CGP-FN-667',
  name: '웨이브 중 시간이 지나면 식물의 체력이 준다',
  platforms: ['windows'],
  precondition: ['웨이브 중에 심은 식물이 있다'],
  params: z.object({
    허용: z.number().min(0.01).max(0.2).describe('체력이 줄었다고 보는 최소 변화 — 0.01 에서 0.2 사이').default(0.05),
  }),
  expected: null,
});

const 머리위 = defineCase({
  tcId: 'CGP-FN-674',
  name: '식물에 다가가면 머리 위에 레벨 1~5 를 나타내는 방패 숫자가 나타난다',
  platforms: ['windows'],
  precondition: ['심은 식물이 있다'],
  params: null,
  expected: null,
});

const 먹이로회복 = defineCase({
  tcId: 'CGP-FN-669',
  name: '체력이 준 식물에게 C 로 고기를 먹이면 식물의 체력이 회복된다',
  platforms: ['windows'],
  precondition: ['체력이 준 식물이 있다'],
  params: null,
  expected: null,
});

const 치료먼저 = defineCase({
  tcId: 'CGP-FN-673',
  name: '식물 체력이 80% 아래면 C 를 눌렀을 때 먹이기보다 치료를 먼저 한다',
  platforms: ['windows'],
  precondition: ['체력이 80% 아래인 식물이 있다'],
  params: null,
  expected: null,
});

const 레벨업체력 = defineCase({
  tcId: 'CGP-FN-797',
  name: '체력이 준 식물의 레벨을 올리면 식물 체력이 다시 차지 않는다',
  platforms: ['windows'],
  precondition: ['체력이 준 식물이 있다'],
  params: z.object({
    허용: z.number().min(0.1).max(1).describe('레벨이 올랐을 때 체력이 다시 찼다고 보는 최소 오름 — 0.1 에서 1 사이').default(0.5),
  }),
  expected: null,
});

const 고기없는먹이 = defineCase({
  tcId: 'CGP-FN-672',
  name: '고기가 없으면 C 를 눌러도 먹이기와 치료가 멈춘다',
  platforms: ['windows'],
  precondition: ['고기가 0 이다'],
  params: null,
  expected: z.object({
    남은고기: z.number().describe('고기 없음의 고기 수').default(0),
  }),
});

const 식물사라짐 = defineCase({
  tcId: 'CGP-FN-668',
  name: '식물의 체력이 0 이 되면 10초 안에 사라진다',
  platforms: ['windows'],
  precondition: ['체력이 줄고 있는 식물이 있다'],
  params: null,
  expected: z.object({
    한도초: z.number().describe('체력이 0 이 된 뒤 사라지는 데 걸리는 한도(초)').default(10),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-018',
  name: '심은 식물의 체력 — 줄고 회복하고 사라진다',
  platforms: ['windows'],
  precondition: [],
  cases: [웨이브전체력, 체력줆, 머리위, 먹이로회복, 치료먼저, 레벨업체력, 고기없는먹이, 식물사라짐],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  const 보관: { 첫식물: 식물 | null; 웨이브식물: 식물 | null } = { 첫식물: null, 웨이브식물: null };
  const 첫 = (): 식물 => {
    if (보관.첫식물 === null) throw new Error('카운트다운에 심은 식물이 없습니다');
    return 보관.첫식물;
  };
  const 둘째 = (): 식물 => {
    if (보관.웨이브식물 === null) throw new Error('웨이브 중에 심은 식물이 없습니다');
    return 보관.웨이브식물;
  };

  await test.case(웨이브전체력, async ({ params }) => {
    await test.step('카운트다운 중에 식물을 하나 심은 첫 맵 스테이지를 준비한다', async () => {
      await 판에들어가기(game);
      const 심음 = await 자리에서심기(game, 모서리자리[0]!, 'Sniper');
      보관.첫식물 = 심음.식물;
      await verify('카운트다운 중에 식물을 하나 심었다', 심음.심음 && (await 카운트다운중(game)), true, { blocker: true });
    });
    const 잰 = { 읽은수: 0, 줄음: 0 };
    await test.step('카운트다운 동안 식물 체력을 잰다', async () => {
      const 결과 = await 카운트다운체력(game, 첫());
      잰.읽은수 = 결과.읽은수;
      잰.줄음 = 결과.줄음;
      await verify('카운트다운 동안 식물 체력을 두 번 넘게 읽었다', 결과.읽은수 >= 2, true, { blocker: true });
      await verify('카운트다운 중에 식물을 심으면 카운트다운 동안 식물 체력이 줄지 않는다', 결과.줄음 > params.허용, false);
    });
    await test.step('1웨이브가 시작된 뒤 식물 체력을 잰다', async () => {
      await 웨이브시작까지(game, 30);
      const 줄었나 = await 체력줄어드나(game, 첫(), 20, params.허용);
      await verify('1웨이브가 시작된 뒤에는 식물 체력이 줄기 시작한다', 줄었나, true);
    });
  });

  await test.case(체력줆, async ({ params }) => {
    await test.step('웨이브 중에 식물을 심어 준비한다', async () => {
      await 웨이브시작까지(game, 40);
      const 심음 = await 자리에서심기(game, 모서리자리[1]!, 'Sniper');
      보관.웨이브식물 = 심음.식물;
      await verify('웨이브 중에 심은 식물이 있다', 심음.심음 && !(await 카운트다운중(game)), true, { blocker: true });
    });
    await test.step('웨이브 중 식물 체력을 시간을 두고 두 번 읽는다', async () => {
      const 줄었나 = await 체력줄어드나(game, 둘째(), 25, params.허용);
      await verify('웨이브 중 시간이 지나면 식물의 체력이 준다', 줄었나, true);
    });
  });

  await test.case(머리위, async () => {
    await test.step('심은 식물이 있는지 기다린다', async () => {
      await 식물있을때까지(game, 10);
    });
    await test.step('식물에 다가가 머리 위 방패 숫자를 확인한다', async () => {
      await 식물곁서기(game, 첫());
      const 표시 = await 머리위표시(game);
      await verify('식물에 다가가면 머리 위에 레벨 1~5 를 나타내는 방패 숫자가 나타난다', 표시.방패숫자, true);
    });
    await test.step('식물에 다가가 머리 위 초록 막대를 확인한다', async () => {
      const 표시 = await 머리위표시(game);
      await verify('식물 머리 위에 체력을 나타내는 초록 막대가 나타난다', 표시.초록막대, true);
    });
    await test.step('식물에 다가가 머리 위 노란 막대를 확인한다', async () => {
      const 표시 = await 머리위표시(game);
      await verify('식물 머리 위에 먹인 고기를 나타내는 노란 막대가 나타난다', 표시.노란막대, true);
    });
  });

  await test.case(먹이로회복, async () => {
    await test.step('체력이 준 식물을 기다린다', async () => {
      const 줄었다 = await 기다리기(async () => ((await 식물상태(game, 첫()))?.비율 ?? 1) < 0.7, 90_000, 1_000);
      if (!줄었다) throw new Error('90초 안에 식물 체력이 70% 아래로 줄지 않았습니다');
    });
    await test.step('체력이 준 식물 옆에서 C 를 누른다', async () => {
      await 식물곁서기(game, 첫());
      const 결과 = await 먹여보기(game, 첫(), 0.6);
      await verify('체력이 준 식물에게 C 로 고기를 먹이면 식물의 체력이 회복된다', 결과.체력뒤 > 결과.체력앞 + 0.2, true);
    });
  });

  await test.case(치료먼저, async () => {
    await test.step('체력이 80% 아래로 내려간 식물을 기다린다', async () => {
      const 줄었다 = await 기다리기(async () => ((await 식물상태(game, 첫()))?.비율 ?? 1) < 0.8, 90_000, 1_000);
      if (!줄었다) throw new Error('90초 안에 식물 체력이 80% 아래로 줄지 않았습니다');
    });
    await test.step('체력 80% 아래 식물 옆에서 C 를 짧게 누른다', async () => {
      await 식물곁서기(game, 첫());
      const 결과 = await 먹여보기(game, 첫(), 0.05);
      const 치료먼저했나 = 결과.체력뒤 > 결과.체력앞 + 0.2 && 결과.먹인뒤 <= 결과.먹인앞;
      await verify('식물 체력이 80% 아래면 C 를 눌렀을 때 먹이기보다 치료를 먼저 한다', 치료먼저했나, true);
    });
  });

  await test.case(레벨업체력, async ({ params }) => {
    await test.step('레벨을 올릴 체력이 준 식물을 기다린다', async () => {
      const 줄었다 = await 기다리기(async () => ((await 식물상태(game, 첫()))?.비율 ?? 1) < 0.99, 40_000, 1_000);
      if (!줄었다) throw new Error('40초 안에 식물 체력이 줄지 않았습니다');
    });
    await test.step('체력이 준 식물을 먹여 레벨을 올린다', async () => {
      await 식물곁서기(game, 첫());
      const 결과 = await 레벨올리기(game, 첫(), 2);
      await verify('식물 레벨이 오른다', 결과.레벨뒤 >= 2, true, { blocker: true });
      await verify('체력이 준 식물의 레벨을 올리면 식물 체력이 다시 차지 않는다', 결과.체력뒤 > 결과.체력앞 + params.허용, false);
    });
  });

  await test.case(고기없는먹이, async ({ expected }) => {
    await test.step('고기를 0 으로 맞춰 준비한다', async () => {
      const 남은 = await 고기비우기(game, 첫());
      await verify('고기가 0 이다', 남은, expected.남은고기, { blocker: true });
    });
    await test.step('고기 0 에서 식물 옆 C 를 누른다', async () => {
      const 결과 = await 고기없이먹이기(game, 첫());
      const 멈춤 = 결과.고기뒤 === 0 && 결과.체력뒤 <= 결과.체력앞 + 0.05 && 결과.먹인뒤 <= 결과.먹인앞;
      await verify('고기가 없으면 C 를 눌러도 먹이기와 치료가 멈춘다', 멈춤, true);
    });
  });

  await test.case(식물사라짐, async ({ expected }) => {
    await test.step('체력이 줄고 있는 식물을 기다린다', async () => {
      await 기다리기(async () => (await 식물상태(game, 둘째())) !== null, 5_000, 500);
      if ((await 식물상태(game, 둘째())) === null) throw new Error('체력이 줄고 있는 식물이 없습니다');
    });
    await test.step('식물 체력이 0 이 될 때까지 둔다', async () => {
      const 결과 = await 체력0까지지켜보기(game, 둘째(), 160, expected.한도초);
      await verify('식물의 체력이 0 이 되면 10초 안에 사라진다', 결과.안에사라짐, true);
    });
  });
});
