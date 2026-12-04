import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 읽을길없음 } from './helpers/held.helper.js';
import { 고기수 } from './helpers/plant.helper.js';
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

const 물위심기 = defineCase({
  tcId: 'CAT-FN-PLANT-028',
  name: '가을 밤의 허수아비 판 미리보기를 물 위에 두고 X 키 입력 시 식물이 심기지 않고 고기가 그대로 표시된다',
  platforms: ['windows'],
  precondition: ['가을 밤의 허수아비 판 · 고기 5 이상'],
  held: '보류 — 가을 밤의 허수아비에서 물이 드러난 자리를 가를 칸이 없음. /Water 는 맵 전체 아래 평면 하나(자식 0)이고 미리보기 높이는 어디서나 1.06 이라 물 위인지 알 수 없음 (해 본 것: `20261204044317950-허수아비물살피기.json` · 시작 자리에서 위 · 아래 · 오른쪽 · 왼쪽 끝까지 걸어가 X 로 미리보기를 열고 X 를 한 번 더 누르기 4번 · 다른 칸: 미리보기 Transform.position 높이(4곳 모두 1.06)와 /Water 자리 · 행동 뒤 결과: 끝 3곳에서 IsPlantable false · 고기 125 그대로였지만 그 자리가 길 막음 띠 PlantBlocking (5) · (16) 과 걸쳐 물 때문인지 가를 수 없음 · 같은 순간 계산: 해당 없음(시간에 따라 변경되는 값이 아님) · 다른 장면: 해당 없음(요구사항이 가을 밤의 허수아비 물을 말함))',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-016',
  name: '가을 밤의 허수아비에서 첫 웨이브 시작을 보고 물 위에 심어 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [웨이브시작, 물위심기],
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

  await test.case(물위심기, async () => {
    await test.step('미리보기를 물 위에 두고 X 키 입력', async () => {
      await verify('고기가 5 이상이다', (await 고기수(game)) >= 5, true, { blocker: true });
      await verify('식물이 심기지 않고 고기가 그대로 표시된다', await 읽을길없음(game, '가을 밤의 허수아비 물 위 자리'), true);
    });
  });
});
