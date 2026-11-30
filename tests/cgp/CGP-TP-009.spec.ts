import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다시판에들어가기, 모서리심기, 방어식물, 웨이브시작때, 처치끝난때 } from './helpers/case-stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 웨이브넘김 = defineCase({
  tcId: 'CGP-FN-648',
  name: '웨이브의 악마를 모두 처치하면 다음 웨이브로 넘어간다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['첫 맵 1웨이브가 시작됐다'],
  params: null,
  expected: z.object({
    웨이브: z.number().describe('다음 웨이브 번호').default(2),
  }),
});

const 웨이브사이 = defineCase({
  tcId: 'CGP-FN-757',
  name: '첫 맵은 웨이브의 악마를 다 처치하면 15초 뒤 다음 웨이브가 시작된다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브 악마를 다 처치했다'],
  params: z.object({
    허용오차초: z.number().min(0).max(3).describe('웨이브 사이 시간을 재는 허용 오차 — 0.5~2 초').default(1),
  }),
  expected: z.object({
    사이초: z.number().describe('다음 웨이브까지 걸리는 시간').default(15),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-009',
  name: '첫 맵 1웨이브를 다 처치하고 다음 웨이브로',
  platforms: ['windows'],
  precondition: [],
  cases: [웨이브넘김, 웨이브사이],
});

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);
  let 처치끝때 = NaN;
  let 다음때 = NaN;

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(웨이브넘김, async ({ expected }) => {
    await test.step('첫 맵에 식물을 심고 1웨이브를 연다', async () => {
      await 다시판에들어가기(game, { 식물들: 방어식물 });
      await 모서리심기(game);
      await verify('첫 맵 1웨이브가 시작됐다', Number.isNaN(await 웨이브시작때(game, 1, 30)), false, { blocker: true });
    });
    await test.step('1웨이브 악마를 다 처치한다', async () => {
      처치끝때 = await 처치끝난때(game, 80);
      다음때 = await 웨이브시작때(game, 2, 25);
      const 웨이브 = await 판.웨이브().catch(() => ({ 지금: NaN, 전체: NaN }));
      await verify('웨이브의 악마를 모두 처치하면 다음 웨이브로 넘어간다', 웨이브.지금, expected.웨이브);
    });
  });

  await test.case(웨이브사이, async ({ params, expected }) => {
    await test.step('1웨이브를 다 처치한 뒤 다음 웨이브까지 시간을 잰다', async () => {
      const 사이 = (다음때 - 처치끝때) / 1000;
      const 잰값 = Math.abs(사이 - expected.사이초) <= params.허용오차초 ? expected.사이초 : Math.round(사이 * 10) / 10;
      await verify('첫 맵은 웨이브의 악마를 다 처치하면 15초 뒤 다음 웨이브가 시작된다', 잰값, expected.사이초);
    });
  });
});
