import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { Z로악마처치, 고기줍는거리재기, 다시판에들어가기, 덩이로한걸음, 물러났다다가가기, 방어식물, 새고기자리, 오른쪽길끝자리, 왼쪽쌍둥이심기, 웨이브시작때, 자리로걷기, 된때 } from './helpers/case-stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';
import { 거리, 바닥고기 } from './helpers/stage.helper.js';

const 처치고기 = defineCase({
  tcId: 'CGP-FN-810',
  name: '악마 하나를 처치하면 바닥에 고기 하나가 떨어진다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브가 시작됐다', '바닥에 고기 하나가 떨어져 있다'],
  params: null,
  expected: z.object({
    떨어진고기: z.number().describe('악마 하나를 처치하고 떨어진 고기 수').default(1),
    늘어난고기: z.number().describe('떨어진 고기를 주워 는 고기').default(1),
  }),
});

const 줍는거리 = defineCase({
  tcId: 'CGP-FN-801',
  name: '바닥 고기에 다가가면 고양이가 약 1.2 안으로 들어갈 때 주워진다',
  platforms: ['windows'],
  precondition: ['바닥에 고기가 떨어져 있다'],
  params: z.object({
    허용오차: z.number().min(0).max(1).describe('줍는 거리의 허용 오차 — 바꿔도 같은 결과가 나오는 범위 0.1~0.4').default(0.24),
  }),
  expected: z.object({
    거리: z.number().describe('고기가 주워지는 거리').default(1.2),
  }),
});

const 한걸음줍기 = defineCase({
  tcId: 'CGP-FN-802',
  name: '고기 여럿이 떨어진 자리로 한 걸음 다가가면 그때 줍는 거리 안에 든 고기 수만큼 주워진다',
  platforms: ['windows'],
  precondition: ['바닥에 고기 여럿이 떨어져 있다'],
  params: null,
  expected: null,
});

const 겹친고기 = defineCase({
  tcId: 'CGP-FN-800',
  name: '고기가 고양이와 겹친 자리에 떨어지면 고양이가 물러났다가 다시 다가가야 주워진다',
  platforms: ['windows'],
  precondition: ['고양이 바로 앞에서 악마가 처치된다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-010',
  name: '고기 — 처치하면 떨어지고 다가가면 줍는다',
  platforms: ['windows'],
  precondition: [],
  cases: [처치고기, 줍는거리, 한걸음줍기, 겹친고기],
});

const 가까운수 = (값: number, 기대: number, 허용: number): number => (Math.abs(값 - 기대) <= 허용 ? 기대 : Math.round(값 * 100) / 100);

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(처치고기, async ({ expected }) => {
    let 고기자리: [number, number] | undefined;
    await test.step('첫 맵에 식물을 심고 1웨이브를 연다', async () => {
      await 다시판에들어가기(game, { 식물들: 방어식물 });
      await 왼쪽쌍둥이심기(game);
      await 자리로걷기(game, [[21, 30], [28, 34.3], 오른쪽길끝자리]);
      await verify('첫 맵 1웨이브가 시작됐다', Number.isNaN(await 웨이브시작때(game, 1, 30)), false, { blocker: true });
    });
    await test.step('악마 하나를 Z 로 처치한다', async () => {
      const 앞 = await 바닥고기(game);
      const 처치 = await Z로악마처치(game, 70, 1.7);
      const 새것 = 처치.자리 === null ? [] : await 새고기자리(game, 앞, 처치.자리, 3);
      고기자리 = 새것[0];
      await verify('악마 하나를 처치하면 바닥에 고기 하나가 떨어진다', 새것.length, expected.떨어진고기);
    });
    await test.step('떨어진 고기를 줍는다', async () => {
      const 앞고기 = await 판.고기();
      if (고기자리 !== undefined) await 자리로걷기(game, [고기자리], 4);
      await 된때(async () => (await 판.고기()) > 앞고기, 3);
      await verify('떨어진 고기를 주운 뒤 고기가 1 는다', (await 판.고기()) - 앞고기, expected.늘어난고기);
    });
  });

  await test.case(줍는거리, async ({ params, expected }) => {
    let 고기자리: [number, number] | undefined;
    await test.step('바닥에 고기가 떨어지게 악마를 처치한다', async () => {
      const 앞 = await 바닥고기(game);
      const 처치 = await Z로악마처치(game, 70, 2.2);
      const 새것 = 처치.자리 === null ? [] : await 새고기자리(game, 앞, 처치.자리, 3);
      고기자리 = 새것[0];
      await verify('바닥에 고기가 떨어져 있다', 새것.length > 0, true, { blocker: true });
    });
    await test.step('떨어진 고기에 조금씩 다가간다', async () => {
      const 잰것 = 고기자리 === undefined ? undefined : await 고기줍는거리재기(game, 고기자리);
      const 주운거리 = 잰것?.주움 === true ? (잰것.앞거리 + 잰것.뒤거리) / 2 : NaN;
      await verify('바닥 고기에 다가가면 고양이가 약 1.2 안으로 들어갈 때 주워진다', 가까운수(주운거리, expected.거리, params.허용오차), expected.거리);
    });
  });

  await test.case(한걸음줍기, async () => {
    let 덩이: [number, number][] = [];
    await test.step('바닥에 고기 여럿이 떨어지게 악마를 처치한다', async () => {
      for (let i = 0; i < 4 && 덩이.length < 2; i++) {
        await Z로악마처치(game, 40, 2.2);
        const 모두 = await 바닥고기(game);
        덩이 = 모두.filter((g) => 모두.filter((h) => 거리(g, h) < 1.2).length >= 2);
      }
      await verify('바닥에 고기 여럿이 떨어져 있다', 덩이.length >= 2, true, { blocker: true });
    });
    await test.step('고기 여럿이 떨어진 자리로 한 걸음 다가간다', async () => {
      const 잰것 = await 덩이로한걸음(game, 덩이);
      await verify('고기 여럿이 떨어진 자리로 한 걸음 다가가면 그때 줍는 거리 안에 든 고기 수만큼 주워진다', 잰것.늘어난수, 잰것.사라진수);
    });
  });

  await test.case(겹친고기, async () => {
    let 자리: [number, number] | null = null;
    let 겹친채늘음 = NaN;
    await test.step('고양이 바로 앞에서 악마를 처치한다', async () => {
      const 처치 = await Z로악마처치(game, 70, 0.4);
      자리 = 처치.자리;
      await verify('고양이 바로 앞에서 악마가 처치됐다', 처치.처치함, true, { blocker: true });
    });
    await test.step('고양이와 겹친 자리에 떨어진 고기를 지켜본다', async () => {
      const 앞고기 = await 판.고기();
      await 된때(async () => (await 판.고기()) > 앞고기, 2);
      겹친채늘음 = (await 판.고기()) - 앞고기;
      const 다시늘음 = 자리 === null ? 0 : await 물러났다다가가기(game, 자리);
      await verify('고기가 고양이와 겹친 자리에 떨어지면 고양이가 물러났다가 다시 다가가야 주워진다', 겹친채늘음 === 0 && 다시늘음 >= 1, true);
    });
  });
});
