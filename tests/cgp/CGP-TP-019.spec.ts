import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  고기,
  고기넉넉할때까지,
  길게먹이기,
  등지고먹이기,
  먹이며쏨,
  모서리자리,
  미리보기닫기,
  식물상태,
  웨이브시작까지,
  자리에서심기,
  짧게먹이기,
  톡먹이고떠나기,
} from './helpers/case-plant.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import type { 식물 } from './helpers/stage.helper.js';

const 짧게길게 = defineCase({
  tcId: 'CGP-FN-811',
  name: 'C 를 짧게 누르면 먹이 막대가 다 찰 때까지 먹인다',
  platforms: ['windows'],
  precondition: ['체력이 가득한 식물 곁에 고기가 넉넉히 있다'],
  params: null,
  expected: z.object({
    먹이막대: z.number().describe('레벨 1 식물의 먹이 막대 — 다음 레벨까지 드는 고기').default(5),
  }),
});

const 등지고 = defineCase({
  tcId: 'CGP-FN-737',
  name: '고양이가 식물을 등진 채 C 를 누르면 먹이가 들어가지 않는다',
  platforms: ['windows'],
  precondition: ['식물 곁에 고기가 넉넉히 있다'],
  params: null,
  expected: null,
});

const 벗어나면 = defineCase({
  tcId: 'CGP-FN-738',
  name: 'C 를 짧게 눌러 걸어 둔 먹이는 고양이가 식물 곁을 벗어나면 끊긴다',
  platforms: ['windows'],
  precondition: ['식물 곁에 고기가 넉넉히 있다'],
  params: null,
  expected: null,
});

const 먹이며쏘기 = defineCase({
  tcId: 'CGP-FN-796',
  name: '쌍둥이 꽃에 C 로 먹이면 먹이는 동안에도 쌍둥이 꽃이 악마를 쏜다',
  platforms: ['windows'],
  precondition: ['쌍둥이 꽃 곁으로 악마가 오고 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-019',
  name: '먹이기 — C 를 짧게 · 길게 · 등지고 · 벗어나며',
  platforms: ['windows'],
  precondition: [],
  cases: [짧게길게, 등지고, 벗어나면, 먹이며쏘기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  const 보관: { 쌍둥이: 식물 | null } = { 쌍둥이: null };
  const 꽃 = (): 식물 => {
    if (보관.쌍둥이 === null) throw new Error('심어 둔 쌍둥이 꽃이 없습니다');
    return 보관.쌍둥이;
  };

  await test.case(짧게길게, async ({ expected }) => {
    await test.step('체력이 가득한 식물 곁에 고기가 넉넉히 있는 첫 맵 스테이지를 준비한다', async () => {
      await 판에들어가기(game);
      const 심음 = await 자리에서심기(game, 모서리자리[0]!, 'Blaster');
      보관.쌍둥이 = 심음.식물;
      const 가득 = 심음.식물 !== null && ((await 식물상태(game, 심음.식물))?.비율 ?? 0) >= 0.99;
      await verify('체력이 가득한 식물 곁에 고기가 넉넉히 있다', 가득 && (await 고기(game)) > expected.먹이막대, true, { blocker: true });
    });
    await test.step('식물 쪽을 보고 C 를 짧게 누른다', async () => {
      const 결과 = await 짧게먹이기(game, 꽃());
      await verify('C 를 짧게 누르면 먹이 막대가 다 찰 때까지 먹인다', 결과.먹인양, expected.먹이막대);
    });
    await test.step('식물 쪽을 보고 C 를 길게 누르다 뗀다', async () => {
      const 결과 = await 길게먹이기(game, 꽃(), 1);
      await verify('C 를 누르는 동안 먹인다', 결과.누르는동안 > 0, true, { blocker: true });
      await verify('C 를 길게 누를 때는 누르는 동안만 먹인다', 결과.뗀뒤 > 0, false);
    });
  });

  await test.case(등지고, async () => {
    await test.step('식물 곁에 고기가 넉넉히 있는 상태를 기다린다', async () => {
      await 고기넉넉할때까지(game, 2, 10);
    });
    await test.step('고양이가 식물을 등진 채 C 를 누른다', async () => {
      const 결과 = await 등지고먹이기(game, 꽃());
      await verify('고양이가 식물을 등지고 서 있다', 결과.등졌나, true, { blocker: true });
      await verify('고양이가 식물을 등진 채 C 를 누르면 먹이가 들어가지 않는다', 결과.먹인양, 0);
    });
  });

  await test.case(벗어나면, async () => {
    await test.step('먹이를 걸 만큼 고기가 있는 상태를 기다린다', async () => {
      await 고기넉넉할때까지(game, 2, 10);
    });
    await test.step('C 를 짧게 눌러 먹이를 건 뒤 식물 곁을 벗어난다', async () => {
      const 결과 = await 톡먹이고떠나기(game, 꽃());
      await verify('먹이 막대에 채울 고기가 2 넘게 남아 있다', 결과.남은필요 >= 2, true, { blocker: true });
      await verify('C 를 짧게 눌러 걸어 둔 먹이는 고양이가 식물 곁을 벗어나면 끊긴다', 결과.먹인양 < 결과.남은필요, true);
    });
  });

  await test.case(먹이며쏘기, async () => {
    await test.step('쌍둥이 꽃 곁으로 악마가 오는 웨이브를 기다린다', async () => {
      const 시작 = await 웨이브시작까지(game, 60);
      if (!시작) throw new Error('60초 안에 1웨이브가 시작되지 않았습니다');
    });
    await test.step('쌍둥이 꽃에 C 로 먹이는 동안 악마가 다가오게 둔다', async () => {
      const 결과 = await 먹이며쏨(game, 꽃(), 3, 50);
      await verify('쌍둥이 꽃 곁으로 악마가 온다', 결과.악마곁, true, { blocker: true });
      await verify('쌍둥이 꽃에 C 로 먹이면 먹이는 동안에도 쌍둥이 꽃이 악마를 쏜다', 결과.먹이며쏨, true);
    });
  });
});
