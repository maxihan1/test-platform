import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 경유걷기, 닿아서회수하기, 빈땅에서심기시도, 자리에서심기시도 } from './helpers/plant-flow.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 장애물자리: [number, number] = [60, 28.9];
const 장애물경유: [number, number][] = [[38, 29], [60, 27.6]];
const 빈땅후보: [number, number][] = [[40, 34], [41, 32.5], [38, 36.5], [33, 36]];

const 판정자리 = defineCase({
  tcId: 'CAT-FN-PLANT-021',
  name: '고요한 유적지 2 판 판정 false 자리에서 X 키 입력 시 식물이 심기지 않고 고기가 40 으로 표시된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판 · 고기 40'],
  params: null,
  expected: null,
});

const 장애물 = defineCase({
  tcId: 'CAT-FN-PLANT-026',
  name: '고요한 유적지 2 판 미리보기를 장애물 상자에 걸치고 X 키 입력 시 식물이 심기지 않고 고기가 40 으로 표시된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판 · 고기 40'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-014',
  name: '고요한 유적지 2 에서 판정 false 자리와 장애물에 불 꽃을 심어 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [판정자리, 장애물],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고요한 유적지 2 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '고요한 유적지 2' });
  });

  await test.case(판정자리, async () => {
    await test.step('판정 false 자리에서 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('고요한 유적지 2 판이 노출된다', await 장면이름(game), 'BossRoom4_2', { blocker: true });
      await verify('시작 고기가 40 으로 표시된다', await 판.고기글(), '40', { blocker: true });
      const 값 = await 자리에서심기시도(game, 장애물자리, '', 'ObstacleBlock', 장애물경유);
      await verify('심기 판정이 false 로 표시된다', 값.심기판정, 'false');
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기 = await verify('고기가 40 으로 표시된다', await 판.고기글(), '40');
      await verify('식물이 심기지 않고 고기가 40 으로 표시된다', 안심김 && 고기, true);
    });
    await test.step('빈 땅 쪽으로 돌아가기', async () => {
      await 경유걷기(game, [[60, 27.6], [38, 29]]);
    });
    await test.step('판정 true 빈 땅에서 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      const 값 = await 빈땅에서심기시도(game, 빈땅후보);
      await verify('심기 판정이 true 로 표시된다', 값.심기판정, 'true');
      await verify('고기가 35 로 표시된다', await 판.고기글(), '35');
    });
  });

  await test.case(장애물, async () => {
    await test.step('심은 불 꽃 회수', async () => {
      await 닿아서회수하기(game);
    });
    await test.step('미리보기를 장애물 상자에 걸치고 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('회수 뒤 고기가 40 으로 표시된다', await 판.고기글(), '40', { blocker: true });
      const 값 = await 자리에서심기시도(game, 장애물자리, '', 'ObstacleBlock', 장애물경유);
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기 = await verify('고기가 40 으로 표시된다', await 판.고기글(), '40');
      await verify('식물이 심기지 않고 고기가 40 으로 표시된다', 안심김 && 고기, true);
    });
  });
});
