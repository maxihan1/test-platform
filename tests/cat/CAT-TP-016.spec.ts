import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 웨이브시작 = defineCase({
  tcId: 'CAT-FN-STAGE-008',
  name: '가을 밤의 허수아비 판 웨이브 1 시작까지 대기 시 남은 악마 수가 3 으로 표시된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['가을 밤의 허수아비 판 웨이브 0/7'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-016',
  name: '가을 밤의 허수아비에서 첫 웨이브 시작을 보고 물 위에 심어 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [웨이브시작],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('가을 밤의 허수아비 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '가을 밤의 허수아비' });
  });

  await test.case(웨이브시작, async () => {
    await test.step('웨이브 1 시작까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      const 앞웨이브 = await 판.웨이브글();
      await verify('웨이브 전 판 화면이 노출된다', 앞웨이브.startsWith('0/'), true, { blocker: true });
      await verify('웨이브 1 이 시작된다', await 판.웨이브가바뀔때까지(앞웨이브, 60), true, { blocker: true });
      await verify('남은 악마 수가 3 으로 표시된다', await 판.남은악마글(), '3');
    });
  });
});
