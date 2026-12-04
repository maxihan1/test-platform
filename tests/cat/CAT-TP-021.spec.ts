import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { C키로먹이기, 가까운식물레벨, 가까운식물체력, 식물머리글, 식물옆으로가기, 튜토리얼행동까지 } from './helpers/combat.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 튜토리얼들어가기 } from './helpers/tutorial.helper.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';

const 튜토리얼열기 = defineCase({
  tcId: 'CAT-FN-MENU-006',
  name: '메인 메뉴 화면 튜토리얼 장면 열기 시 "로딩 중" 팝업이 노출된다',
  platforms: ['windows'],
  precondition: ['메인 메뉴 화면 · 튜토리얼 처음 진입'],
  params: null,
  expected: null,
});

const 머리위레벨1 = defineCase({
  tcId: 'CAT-FN-PLANT-018',
  name: '튜토리얼 레벨 1 불 꽃에 다가가기 시 머리 위에 "1" 과 "0/5"가 표시된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 레벨 1 불 꽃 심은 상태'],
  params: null,
  expected: null,
});

const 치료 = defineCase({
  tcId: 'CAT-FN-PLANT-007',
  name: '튜토리얼 C 키 0.6초 입력 시 불 꽃 체력이 2 늘어난다',
  platforms: ['windows'],
  precondition: ['튜토리얼 불 꽃 체력 1 · 닿은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-021',
  name: '튜토리얼을 처음부터 해서 불 꽃을 심고 치료한다',
  platforms: ['windows'],
  precondition: [],
  cases: [튜토리얼열기, 머리위레벨1, 치료],
});

test(procedure, async ({ game }) => {
  const 메뉴 = 메인메뉴화면.지금(game);

  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메인 메뉴 화면 준비', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
  });

  await test.case(튜토리얼열기, async () => {
    await test.step('메인 메뉴 진입', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
    });
    await test.step('튜토리얼 장면 열기', async () => {
      await 메뉴.튜토리얼누르기();
      await verify('"로딩 중" 팝업이 노출된다', await 메뉴.로딩팝업이뜨나(), true);
    });
  });

  await test.case(머리위레벨1, async () => {
    await test.step('튜토리얼 진행해 불 꽃 심기', async () => {
      await 튜토리얼들어가기(game);
      await 튜토리얼행동까지(game, 'HealPlant');
      await verify('레벨 1 불 꽃이 노출된다', (await 가까운식물레벨(game)) === 1, true, { blocker: true });
    });
    await test.step('레벨 1 불 꽃에 다가가기', async () => {
      await verify('고양이가 불 꽃에 닿는다', await 식물옆으로가기(game), true, { blocker: true });
      const 레벨 = await verify('식물 머리 위에 "1"이 표시된다', await 식물머리글(game, 'LevelText'), '1');
      const 고기 = await verify('식물 머리 위에 "0/5"가 표시된다', await 식물머리글(game, 'MeatText'), '0/5');
      await verify('머리 위에 "1" 과 "0/5"가 표시된다', 레벨 && 고기, true);
    });
  });

  await test.case(치료, async () => {
    await test.step('튜토리얼 불 꽃 치료 단계 진행', async () => {
      await 튜토리얼들어가기(game);
      await 튜토리얼행동까지(game, 'HealPlant');
      await verify('불 꽃 체력이 1 로 표시된다', (await 가까운식물체력(game)) === 1, true, { blocker: true });
      await verify('고양이가 불 꽃에 닿는다', await 식물옆으로가기(game), true, { blocker: true });
    });
    await test.step('C 키 0.6초 입력', async () => {
      const 먹임 = await C키로먹이기(game, 0.6);
      await verify('불 꽃 체력이 2 늘어난다', 먹임.체력늘음, 2);
      await verify('고기가 2 줄어든다', 먹임.고기줄음, 2);
    });
  });
});
