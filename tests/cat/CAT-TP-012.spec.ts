import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  가까운불꽃거리,
  불꽃들,
  불꽃이없으면심기,
  식물에닿기,
  자리에서심기시도,
  첫피해숫자글,
  체력구간에서먹이기,
} from './helpers/plant-flow.helper.js';
import { 새판에심기 } from './helpers/combat.helper.js';
import { 눈사람남은악마치우기, 눈사람웨이브넘기기 } from './helpers/observe.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 고른캐릭터데이터 } from './helpers/table.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 셋 = ['불 꽃', '눈 버섯', '독뿡이'];

const 띠안팎 = defineCase({
  tcId: 'CAT-FN-PLANT-025',
  name: '소심한 눈사람 판 미리보기를 길 막음 띠 안에 두고 X 키 입력 시 식물이 심기지 않고 고기가 그대로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 1 중 · 고기 5 이상'],
  params: null,
  expected: null,
});

const 루미오라 = defineCase({
  tcId: 'CAT-FN-CHAR-012',
  name: '루미가 가까이 있는 채 불 꽃 첫 공격까지 대기 시 첫 피해 숫자가 36 으로 표시된다',
  platforms: ['windows'],
  precondition: ['루미 · 불 꽃과 1칸 안 상태'],
  params: null,
  expected: null,
});

const 체력79 = defineCase({
  tcId: 'CAT-FN-PLANT-005',
  name: '체력 79% 불 꽃에 C 키 0.6초 입력 시 먹은 고기가 "0/5"로 표시된다',
  platforms: ['windows'],
  precondition: ['레벨 1 불 꽃 체력 79% · 닿은 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 체력80 = defineCase({
  tcId: 'CAT-FN-PLANT-006',
  name: '체력 80% 불 꽃에 C 키 0.6초 입력 시 먹은 고기가 "0/5"보다 늘어난다',
  platforms: ['windows'],
  precondition: ['레벨 1 불 꽃 체력 80% · 닿은 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-012',
  name: '소심한 눈사람 첫 웨이브 중에 루미로 띠 안팎에 심고 불 꽃 곁에서 피해와 치료를 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [띠안팎, 루미오라, 체력79, 체력80],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: 셋, 맵: '소심한 눈사람' });
  });

  await test.step('첫 웨이브 시작 대기', async () => {
    const 판 = await 판화면.지금(game);
    await 판.웨이브가바뀔때까지('0/6', 90);
  });

  await test.case(띠안팎, async () => {
    await test.step('남은 악마 치우기', async () => {
      await 눈사람남은악마치우기(game);
    });
    await test.step('미리보기를 길 막음 띠 안에 두고 X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브가 "1/6" 으로 표시된다', await 판.웨이브글(), '1/6', { blocker: true });
      await verify('고기가 5 이상인 상태로 표시된다', Number(await 판.고기글()) >= 5, true, { blocker: true });
      const 값 = await 자리에서심기시도(game, [18, 34], 'UpArrow', 'PlantBlocking');
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기유지 = await verify('띠 안 시도 뒤 고기 수가 유지된다', 값.고기뒤 === 값.고기앞, true);
      await verify('식물이 심기지 않고 고기가 그대로 표시된다', 안심김 && 고기유지, true);
    });
    await test.step('미리보기를 빈 땅에 두고 X 키 입력', async () => {
      const 값 = await 자리에서심기시도(game, [14, 30], 'UpArrow', '빈땅');
      const 심김 = await verify('식물이 심긴다', 값.식물뒤 === 값.식물앞 + 1, true);
      const 줄어듦 = await verify('고기 5 가 소모된다', 값.고기앞 - 값.고기뒤, 5);
      await verify('식물이 심기고 고기가 5 줄어든다', 심김 && 줄어듦, true);
    });
  });

  await test.case(루미오라, async () => {
    await test.step('치운 웨이브 대신 다음 웨이브 악마 부르기', async () => {
      await 불꽃이없으면심기(game, [14, 30], 'UpArrow');
      await 눈사람웨이브넘기기(game, 1);
    });
    await test.step('루미가 가까이 있는 채 불 꽃 첫 공격까지 대기', async () => {
      await verify('루미 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'LumiData', { blocker: true });
      await verify('불 꽃과 거리가 1칸 이하로 표시된다', (await 가까운불꽃거리(game)) <= 1, true, { blocker: true });
      await verify('첫 피해 숫자가 36 으로 표시된다', await 첫피해숫자글(game, 90), '36');
    });
  });

  await test.case(체력79, async () => {
    await test.step('새 판에 레벨 1 불 꽃 심기', async () => {
      await 새판에심기(game, 셋, 'RedFlower', 13, 30);
    });
    await test.step('불 꽃에 닿기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('심긴 불 꽃이 1개로 표시된다', (await 불꽃들(game)).length, 1, { blocker: true });
      await verify('레벨 1 불 꽃에 닿은 상태가 된다', (await 식물에닿기(game)) && (await 판.식물머리레벨글()) === '1', true, { blocker: true });
    });
    await test.step('체력 79% 불 꽃에 C 키 0.6초 입력', async () => {
      const 값 = await 체력구간에서먹이기(game, 0.7, 0.79, 150);
      await verify('먹은 고기가 "0/5"로 표시된다', 값.뒤글, '0/5');
    });
  });

  await test.case(체력80, async () => {
    await test.step('새 판에 레벨 1 불 꽃 다시 심기', async () => {
      await 새판에심기(game, 셋, 'RedFlower', 13, 30);
    });
    await test.step('불 꽃에 다시 닿기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('심긴 불 꽃이 1개로 표시된다', (await 불꽃들(game)).length, 1, { blocker: true });
      await verify('레벨 1 불 꽃에 닿은 상태가 된다', (await 식물에닿기(game)) && (await 판.식물머리레벨글()) === '1', true, { blocker: true });
    });
    await test.step('체력 80% 불 꽃에 C 키 0.6초 입력', async () => {
      const 값 = await 체력구간에서먹이기(game, 0.8, 0.81, 150);
      await verify('먹은 고기가 "0/5"보다 늘어난다', 값.먹은수 > 0, true);
    });
  });
});
