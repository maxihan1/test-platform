import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 모서리자리 } from './helpers/case-plant.helper.js';
import { 고기, 고양이수, 둘이첫맵에들어가기, 식물이늘때까지, 심긴식물수, 이P, 이P심을자리에서기 } from './helpers/duo-case.helper.js';
import { 지금장면 } from './helpers/flow.helper.js';

const 패드심기 = defineCase({
  tcId: 'CGP-FN-562',
  name: '2P 가 패드 Y 를 두 번 누르면 2P 앞에 식물이 하나 심긴다',
  platforms: ['windows-switch'],
  precondition: ['2P 고양이가 심을 수 있는 자리에 서 있고 2P 고기가 5 이상이다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-047',
  name: '둘이 하는 판 — 2P 패드로 식물 심기',
  platforms: ['windows-switch'],
  precondition: ['키보드 1P 와 switch 패드 2P 가 같이 한다'],
  cases: [패드심기],
});

test(procedure, async ({ game }) => {
  await test.case(패드심기, async () => {
    let 앞 = NaN;
    await test.step('1P 와 2P 가 식물을 고르고 첫 맵에 들어간다', async () => {
      await 둘이첫맵에들어가기(game);
      await verify('첫 맵에 고양이 둘이 있다', (await 지금장면(game)) === 'BossRoom3' && (await 고양이수(game)) === 2, true, { blocker: true });
    });
    await test.step('2P 고양이를 패드 스틱으로 심을 수 있는 자리에 세운다', async () => {
      await verify('2P 고양이가 심을 수 있는 자리에 서 있다', await 이P심을자리에서기(game, [...모서리자리]), true, { blocker: true });
      await verify('2P 고기가 5 이상이다', (await 고기(game, 이P)) >= 5, true, { blocker: true });
      앞 = await 심긴식물수(game);
    });
    await test.step('2P 가 패드 Y 를 두 번 누른다', async () => {
      await game.key('Pad.Y');
      await game.waitFor("//*[contains(@name,'_Preview(Clone)')]", { timeoutMs: 5_000 });
      await game.key('Pad.Y');
      await verify('2P 앞에 식물이 하나 심긴다', (await 식물이늘때까지(game, 앞)) - 앞, 1);
    });
  });
});
