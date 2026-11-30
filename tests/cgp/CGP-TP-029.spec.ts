import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미리보기닫기, 웨이브시작까지, 원거리악마곁체력, 원거리악마길끝, 자리에서심기, 카운트다운중 } from './helpers/case-plant.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import { 걸어가기, type 식물 } from './helpers/stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 웨이브글 = defineCase({
  tcId: 'CGP-FN-791',
  name: '여섯째 · 아홉째 맵은 카운트다운 동안 웨이브 글이 「0/6」이고 1웨이브가 시작되면 「1/7」이 된다',
  platforms: ['windows'],
  precondition: ['여섯째 맵 「고요한 유적지」에 막 들어갔다'],
  params: null,
  expected: z.object({
    카운트다운글: z.string().describe('카운트다운 동안의 웨이브 글').default('0/6'),
    첫웨이브글: z.string().describe('1웨이브가 시작된 뒤의 웨이브 글').default('1/7'),
  }),
});

const 길끝 = defineCase({
  tcId: 'CGP-FN-789',
  name: '원거리 악마가 나오면 다른 악마처럼 길 끝까지 걸어가 선다',
  platforms: ['windows'],
  precondition: ['여섯째 맵 1웨이브가 시작됐다'],
  params: null,
  expected: null,
});

const 식물안쏨 = defineCase({
  tcId: 'CGP-FN-790',
  name: '원거리 악마가 식물 곁을 지나가면 그 식물을 쏘지 않는다',
  platforms: ['windows'],
  precondition: ['여섯째 맵 길 옆에 식물을 심었다'],
  params: z.object({
    허용: z.number().min(0.06).max(0.2).describe('식물 체력이 쏘여서 줄었다고 보는 초당 줄음 — 0.06 에서 0.2 사이').default(0.08),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-029',
  name: '여섯째 · 아홉째 맵 — 웨이브 글과 원거리 악마',
  platforms: ['windows'],
  precondition: [],
  cases: [웨이브글, 길끝, 식물안쏨],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  const 보관: { 식물: 식물 | null } = { 식물: null };

  await test.case(웨이브글, async ({ expected }) => {
    await test.step('여섯째 맵 「고요한 유적지」에 막 들어간 상태를 준비한다', async () => {
      const 판 = await 판에들어가기(game, { 맵: '고요한 유적지' });
      await verify('여섯째 맵 「고요한 유적지」에 막 들어갔다', (await 판.열렸나()) && (await 카운트다운중(game)), true, { blocker: true });
    });
    await test.step('여섯째 · 아홉째 맵의 카운트다운 동안과 1웨이브 웨이브 글을 확인한다', async () => {
      const 판 = new 스테이지화면(game);
      const 앞글 = await 판.웨이브글();
      const 앞 = await verify('카운트다운 동안 웨이브 글이 기대값과 같다', 앞글, expected.카운트다운글);
      const 시작 = await 웨이브시작까지(game, 120);
      const 뒤글 = await 판.웨이브글().catch(() => '');
      const 뒤 = await verify('1웨이브가 시작된 뒤 웨이브 글이 기대값과 같다', 시작 ? 뒤글 : '1웨이브가 120초 안에 시작되지 않음', expected.첫웨이브글);
      await verify('여섯째 · 아홉째 맵은 카운트다운 동안 웨이브 글이 「0/6」이고 1웨이브가 시작되면 「1/7」이 된다', 앞 && 뒤, true);
    });
  });

  await test.case(길끝, async () => {
    await test.step('여섯째 맵 1웨이브를 기다린다', async () => {
      if (!(await 웨이브시작까지(game, 10))) throw new Error('여섯째 맵 1웨이브가 시작된 상태가 아닙니다');
    });
    await test.step('원거리 악마가 길 끝까지 가는지 지켜본다', async () => {
      const 결과 = await 원거리악마길끝(game);
      await verify('원거리 악마가 나온다', 결과.봤다, true, { blocker: true });
      await verify('원거리 악마가 나오면 다른 악마처럼 길 끝까지 걸어가 선다', 결과.길끝에섬, true);
    });
  });

  await test.case(식물안쏨, async ({ params }) => {
    await test.step('길 옆에 식물을 심어 준비한다', async () => {
      await 걸어가기(game, 42, 30, 8, 0.6);
      const 심음 = await 자리에서심기(game, [46.9, 30.9], 'Sniper');
      보관.식물 = 심음.식물;
      await verify('여섯째 맵 길 옆에 식물을 심었다', 심음.심음, true, { blocker: true });
    });
    await test.step('원거리 악마가 식물 곁을 지나가게 둔다', async () => {
      if (보관.식물 === null) throw new Error('길 옆에 심은 식물이 없습니다');
      const 결과 = await 원거리악마곁체력(game, 보관.식물, 5, 60);
      await verify('원거리 악마가 식물 곁을 3초 넘게 지나간다', 결과.곁초 >= 3, true, { blocker: true });
      await verify('원거리 악마가 식물 곁을 지나가면 그 식물을 쏘지 않는다', 결과.초당줄음 >= params.허용, false);
    });
  });
});
