import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 닿아서회수하기, 자리에서심기시도 } from './helpers/plant-flow.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 길막음자리: [number, number] = [43, 37];
const 빈땅자리: [number, number] = [52.67, 22.3];
const 빈땅경유: [number, number][] = [[42, 32.5], [47.5, 30], [51, 24]];
const 세계수자리: [number, number] = [38.5, 42.5];
const 세계수경유: [number, number][] = [[51, 24], [47.5, 30], [42, 32.5], [41.5, 40.5]];

const 악마길 = defineCase({
  tcId: 'CAT-FN-PLANT-024',
  name: '들쑥날쑥 해변 2 판 미리보기를 악마 길 막음 안에 두고 X 키 입력 시 식물이 심기지 않고 고기가 40 으로 표시된다',
  platforms: ['windows'],
  precondition: ['들쑥날쑥 해변 2 판 · 고기 40'],
  params: null,
  expected: null,
});

const 세계수옆 = defineCase({
  tcId: 'CAT-FN-PLANT-027',
  name: '들쑥날쑥 해변 2 판 미리보기를 세계수 옆에 두고 X 키 입력 시 식물이 심기지 않고 고기가 40 으로 표시된다',
  platforms: ['windows'],
  precondition: ['들쑥날쑥 해변 2 판 · 고기 40'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-015',
  name: '들쑥날쑥 해변 2 에서 길 막음과 세계수 옆에 불 꽃을 심어 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [악마길, 세계수옆],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('들쑥날쑥 해변 2 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '들쑥날쑥 해변 2' });
  });

  await test.case(악마길, async () => {
    await test.step('미리보기를 악마 길 막음 안에 두고 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('들쑥날쑥 해변 2 판이 노출된다', await 장면이름(game), 'BossRoom5_2', { blocker: true });
      await verify('시작 고기가 40 으로 표시된다', await 판.고기글(), '40', { blocker: true });
      const 값 = await 자리에서심기시도(game, 길막음자리, 'UpArrow', 'PathBlock_L', [[42, 32.5]]);
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기 = await verify('고기가 40 으로 표시된다', await 판.고기글(), '40');
      await verify('식물이 심기지 않고 고기가 40 으로 표시된다', 안심김 && 고기, true);
    });
    await test.step('길 옆 빈 땅에서 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await 자리에서심기시도(game, 빈땅자리, '', '빈땅', 빈땅경유);
      await verify('고기가 35 로 표시된다', await 판.고기글(), '35');
    });
  });

  await test.case(세계수옆, async () => {
    await test.step('심은 불 꽃 회수', async () => {
      await 닿아서회수하기(game);
    });
    await test.step('미리보기를 세계수 옆에 두고 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('회수 뒤 고기가 40 으로 표시된다', await 판.고기글(), '40', { blocker: true });
      const 값 = await 자리에서심기시도(game, 세계수자리, 'RightArrow', 'WorldTreeBlock', 세계수경유);
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기 = await verify('고기가 40 으로 표시된다', await 판.고기글(), '40');
      await verify('식물이 심기지 않고 고기가 40 으로 표시된다', 안심김 && 고기, true);
    });
  });
});
