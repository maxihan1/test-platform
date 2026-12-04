import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 마을2웨이브넘기기, 살아있는큰유령종류 } from './helpers/stage-flow.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 큰유령 = defineCase({
  tcId: 'CAT-FN-STAGE-017',
  name: '고양이 마을 2 판 다섯째 웨이브 시작까지 대기 시 다섯째 웨이브에 고양이 마을 2 큰 유령이 나온다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판'],
  elements: ['wave:MonsterSpawner@BossRoom1_2:웨이브5큰유령'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-024',
  name: '고양이 마을 2 다섯째 웨이브 출현을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [큰유령],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고양이 마을 2 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '고양이 마을 2' });
  });

  await test.case(큰유령, async () => {
    let 넷째큰유령: string[] = [];
    await test.step('넷째 웨이브까지 넘기고 넷째 웨이브 큰 유령 종류 기록', async () => {
      await 마을2웨이브넘기기(game, 4);
      넷째큰유령 = await 살아있는큰유령종류(game, 30);
    });
    await test.step('다섯째 웨이브로 넘기기', async () => {
      await 마을2웨이브넘기기(game, 5);
    });
    await test.step('다섯째 웨이브 시작까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 5/6 이 표시된다', await 판.웨이브글(), '5/6', { blocker: true });
      const 종류들 = await 살아있는큰유령종류(game, 60, 넷째큰유령);
      await verify('다섯째 웨이브에 고양이 마을 2 큰 유령이 나온다', 종류들.some((종류) => 종류.startsWith('B1_2_MonsterGhostBig')), true);
    });
  });
});
