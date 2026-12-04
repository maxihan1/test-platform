import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  C키로먹이기,
  가까운식물레벨,
  곁에서기다려체력읽기,
  쓰인고기재기,
  식물머리글,
  식물옆으로가기,
  튜토리얼행동까지,
  회수로늘어난고기,
} from './helpers/combat.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 고기수 } from './helpers/plant.helper.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';

const 레벨업고기 = defineCase({
  tcId: 'CAT-FN-PLANT-008',
  name: '튜토리얼 레벨 2 가 될 때까지 C 키 입력 시 레벨 1 → 2 에 고기 5 가 쓰인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 레벨 1 불 꽃 · 고기 55 이상'],
  params: null,
  expected: null,
});

const 머리위레벨5 = defineCase({
  tcId: 'CAT-FN-PLANT-019',
  name: '튜토리얼 레벨 5 불 꽃에 다가가기 시 머리 위에 "5" 와 "MAX"가 표시된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 레벨 5 불 꽃'],
  params: null,
  expected: null,
});

const 체력유지 = defineCase({
  tcId: 'CAT-FN-PLANT-009',
  name: '튜토리얼 레벨 5 불 꽃 옆에서 20초 대기 시 불 꽃 체력이 5 로 표시된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 레벨 5 불 꽃'],
  params: null,
  expected: null,
});

const 고기그대로 = defineCase({
  tcId: 'CAT-FN-PLANT-010',
  name: '튜토리얼 레벨 5 불 꽃에 C 키 0.6초 입력 시 고기가 그대로 표시된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 레벨 5 불 꽃에 닿은 상태'],
  params: null,
  expected: null,
});

const 회수 = defineCase({
  tcId: 'CAT-FN-PLANT-015',
  name: '튜토리얼 레벨 5 불 꽃에서 F 키 입력 시 고기가 42 늘어난다',
  platforms: ['windows'],
  precondition: ['튜토리얼 레벨 5 불 꽃에 닿은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-065',
  name: '튜토리얼 키우기 단계에서 불 꽃을 레벨 5 까지 키우고 회수한다',
  platforms: ['windows'],
  precondition: [],
  cases: [레벨업고기, 머리위레벨5, 체력유지, 고기그대로, 회수],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('튜토리얼 키우기 단계까지 진입', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
    const 메뉴 = await 메인메뉴화면.열기(game);
    await 메뉴.튜토리얼누르기();
    await 튜토리얼행동까지(game, 'UpgradePlant', 300);
  });

  await test.case(레벨업고기, async () => {
    await test.step('튜토리얼 불 꽃 키우기 단계 진행', async () => {
      await 튜토리얼행동까지(game, 'UpgradePlant');
      await verify('레벨 1 불 꽃이 노출된다', (await 가까운식물레벨(game)) === 1, true, { blocker: true });
      await verify('고기가 55 이상 표시된다', (await 고기수(game)) >= 55, true, { blocker: true });
    });
    await test.step('레벨 2 가 될 때까지 C 키 입력', async () => {
      await verify('레벨 1 → 2 에 고기 5 가 쓰인다', await 쓰인고기재기(game, 2), 5);
    });
    await test.step('레벨 3 이 될 때까지 C 키 입력', async () => {
      await verify('레벨 2 → 3 에 고기 10 이 쓰인다', await 쓰인고기재기(game, 3), 10);
    });
    await test.step('레벨 4 가 될 때까지 C 키 입력', async () => {
      await verify('레벨 3 → 4 에 고기 15 가 쓰인다', await 쓰인고기재기(game, 4), 15);
    });
    await test.step('레벨 5 가 될 때까지 C 키 입력', async () => {
      await verify('레벨 4 → 5 에 고기 25 가 쓰인다', await 쓰인고기재기(game, 5), 25);
    });
  });

  await test.case(머리위레벨5, async () => {
    await test.step('튜토리얼 회수 단계 진행', async () => {
      await 튜토리얼행동까지(game, 'DismantlePlant');
      await verify('레벨 5 불 꽃이 노출된다', (await 가까운식물레벨(game)) === 5, true, { blocker: true });
    });
    await test.step('레벨 5 불 꽃에 다가가기', async () => {
      await verify('고양이가 불 꽃에 닿는다', await 식물옆으로가기(game), true, { blocker: true });
      const 레벨 = await verify('식물 머리 위에 "5"가 표시된다', await 식물머리글(game, 'LevelText'), '5');
      const 고기 = await verify('식물 머리 위에 "MAX"가 표시된다', await 식물머리글(game, 'MeatText'), 'MAX');
      await verify('머리 위에 "5" 와 "MAX"가 표시된다', 레벨 && 고기, true);
    });
  });

  await test.case(체력유지, async () => {
    await test.step('레벨 5 불 꽃 옆으로 이동', async () => {
      await verify('레벨 5 불 꽃이 노출된다', (await 가까운식물레벨(game)) === 5, true, { blocker: true });
      await verify('고양이가 불 꽃에 닿는다', await 식물옆으로가기(game), true, { blocker: true });
    });
    await test.step('레벨 5 불 꽃 옆에서 20초 대기', async () => {
      await verify('불 꽃 체력이 5 로 표시된다', await 곁에서기다려체력읽기(game, 20), 5);
    });
  });

  await test.case(고기그대로, async () => {
    await test.step('레벨 5 불 꽃에 붙기', async () => {
      await verify('레벨 5 불 꽃이 노출된다', (await 가까운식물레벨(game)) === 5, true, { blocker: true });
      await verify('고양이가 불 꽃에 닿는다', await 식물옆으로가기(game), true, { blocker: true });
    });
    await test.step('레벨 5 불 꽃에 C 키 0.6초 입력', async () => {
      const 먹임 = await C키로먹이기(game, 0.6);
      await verify('고기가 그대로 표시된다', 먹임.고기줄음, 0);
    });
  });

  await test.case(회수, async () => {
    await test.step('레벨 5 불 꽃 앞으로 가기', async () => {
      await verify('레벨 5 불 꽃이 노출된다', (await 가까운식물레벨(game)) === 5, true, { blocker: true });
      await verify('고양이가 불 꽃에 닿는다', await 식물옆으로가기(game), true, { blocker: true });
    });
    await test.step('레벨 5 불 꽃에서 F 키 입력', async () => {
      await verify('고기가 42 늘어난다', await 회수로늘어난고기(game), 42);
    });
  });
});
