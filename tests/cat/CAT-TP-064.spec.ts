import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 자리에서심기시도 } from './helpers/plant-flow.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 비용재기 } from './helpers/measure.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 고기줄일자리: [number, number][] = [[24, 18], [26.6, 19], [18, 18], [26, 26]];

const 둘째길 = defineCase({
  tcId: 'CAT-FN-PLANT-023',
  name: '메리 크리스마스 판 미리보기를 둘째 악마 길 막음 안에 두고 X 키 입력 시 식물이 심기지 않고 고기가 20 으로 표시된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 · 고기 20', '메리 크리스마스 판 · 고기 17'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-064',
  name: '메리 크리스마스에서 둘째 악마 길 막음 안팎에 불 꽃을 심어 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [둘째길],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메리 크리스마스 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '메리 크리스마스' });
  });

  await test.case(둘째길, async () => {
    await test.step('미리보기를 둘째 악마 길 막음 안에 두고 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('메리 크리스마스 판이 노출된다', await 장면이름(game), 'BossRoom3_2', { blocker: true });
      await verify('시작 고기가 20 으로 표시된다', await 판.고기글(), '20', { blocker: true });
      const 값 = await 자리에서심기시도(game, [21.2, 16], 'DownArrow', 'Lane2_PathBlock', [[31, 23.7]]);
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기 = await verify('고기가 20 으로 표시된다', await 판.고기글(), '20');
      await verify('식물이 심기지 않고 고기가 20 으로 표시된다', 안심김 && 고기, true);
    });
    await test.step('고기 17 로 맞추기', async () => {
      const 판 = await 판화면.지금(game);
      await 비용재기(game, 고기줄일자리, 'RedFlower', 0, '없음');
      await verify('고기가 17 인 상태로 표시된다', await 판.고기글(), '17', { blocker: true });
    });
    await test.step('둘째 길 옆 빈 땅에서 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await 자리에서심기시도(game, [26.4, 18.9], 'UpArrow', '빈땅');
      await verify('고기가 12 로 표시된다', await 판.고기글(), '12');
    });
  });
});
