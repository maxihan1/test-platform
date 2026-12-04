import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  C를누르고먹은고기글읽기,
  F로회수하기,
  닿아서회수하기,
  달리며읽기,
  먹은고기글읽기,
  불꽃들,
  불꽃이없으면심기,
  스태미나가찰때까지걷기,
  식물에닿기,
  식물에서떨어지기,
  악마한대치기,
  자리로가서바라보기,
  첫피해숫자글,
  카드열고심기,
} from './helpers/plant-flow.helper.js';
import { 고양이, 쉬기, 장면이름 } from './helpers/move.helper.js';
import { 눈사람남은악마치우기 } from './helpers/observe.helper.js';
import { 가까운식물, 미리보기, 식물값 } from './helpers/plant.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 웨이브1시작시각 } from './helpers/stage-flow.helper.js';
import { 고른캐릭터데이터 } from './helpers/table.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 심기자리: [number, number] = [13, 30];

const 이동속도 = defineCase({
  tcId: 'CAT-FN-CHAR-004',
  name: '소심한 눈사람 판 방향키와 Space 키 함께 입력 시 이동 속도가 9 로 표시된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['소심한 눈사람 판 웨이브 전 · 루미'],
  params: null,
  expected: null,
});

const 스태미나 = defineCase({
  tcId: 'CAT-FN-CHAR-005',
  name: '루미 3초 달리기 시 스태미나가 10 보다 낮게 표시된다',
  platforms: ['windows'],
  precondition: ['루미 스태미나 10'],
  params: null,
  expected: null,
});

const 불꽃심기 = defineCase({
  tcId: 'CAT-FN-PLANT-001',
  name: '심기 카드 연 채 X 키 입력 시 미리보기 자리에 불 꽃이 노출된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['루미 · 고기 5 이상 · 빈 땅'],
  params: null,
  expected: null,
});

const 겹치는자리 = defineCase({
  tcId: 'CAT-FN-PLANT-029',
  name: '불 꽃과 겹치는 자리에서 X 키 입력 시 식물이 심기지 않고 고기가 그대로 표시된다',
  platforms: ['windows'],
  precondition: ['불 꽃 1개 심은 상태'],
  params: null,
  expected: null,
});

const 먹이기 = defineCase({
  tcId: 'CAT-FN-PLANT-004',
  name: '불 꽃에 닿지 않은 채 C 키 0.6초 입력 시 먹은 고기가 "0/5"로 표시된다',
  platforms: ['windows'],
  precondition: ['막 심은 레벨 1 불 꽃 · 먹은 고기 0/5'],
  params: null,
  expected: null,
});

const 회수 = defineCase({
  tcId: 'CAT-FN-PLANT-013',
  name: '레벨 1 불 꽃에 닿은 채 F 키 입력 시 불 꽃이 사라진다',
  platforms: ['windows'],
  precondition: ['레벨 1 불 꽃에 닿은 상태 · 심기 카드 닫힘'],
  params: null,
  expected: null,
});

const 루미먹이기 = defineCase({
  tcId: 'CAT-FN-CHAR-015',
  name: '루미로 C 키 0.6초 입력 시 먹은 고기가 "2/5"로 표시된다',
  platforms: ['windows'],
  precondition: ['루미 · 막 심은 레벨 1 불 꽃에 닿은 상태'],
  params: null,
  expected: null,
});

const 루미치기 = defineCase({
  tcId: 'CAT-FN-CHAR-003',
  name: '루미로 Z 키 1회 입력 시 악마 체력이 20 줄어든다',
  platforms: ['windows'],
  precondition: ['루미 · 악마에 붙은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-011',
  name: '소심한 눈사람 웨이브 전에 루미로 달려 보고 불 꽃을 심고 먹이고 회수한 뒤 악마를 친다',
  platforms: ['windows'],
  precondition: [],
  cases: [이동속도, 스태미나, 불꽃심기, 겹치는자리, 먹이기, 회수, 루미먹이기, 루미치기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
  });

  await test.case(이동속도, async () => {
    await test.step('방향키와 Space 키 함께 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('소심한 눈사람 판이 노출된다', await 장면이름(game), 'BossRoom3', { blocker: true });
      await verify('루미 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'LumiData', { blocker: true });
      await verify('웨이브가 "0/6" 으로 표시된다', await 판.웨이브글(), '0/6', { blocker: true });
      const 값 = await 달리며읽기(game, true, 'LeftArrow', 3.5);
      await verify('이동 속도가 9 로 표시된다', 값.속도, 9);
    });
    await test.step('방향키만 입력', async () => {
      const 값 = await 달리며읽기(game, false, 'RightArrow', 3.5);
      await verify('이동 속도가 6 으로 표시된다', 값.속도, 6);
    });
  });

  await test.case(스태미나, async () => {
    await test.step('3초 달리기', async () => {
      await verify('달리기 전 스태미나가 10 으로 표시된다', await game.waitForValue(고양이, 'PlayerMovement.CurStamina', 10, { timeoutMs: 10_000 }).then(() => true, () => false), true, { blocker: true });
      const 값 = await 달리며읽기(game, true, 'LeftArrow', 3);
      await verify('스태미나가 10 보다 낮게 표시된다', 값.스태미나 < 10, true);
    });
    await test.step('달린 뒤 걷기', async () => {
      await verify('스태미나가 10 으로 표시된다', await 스태미나가찰때까지걷기(game, 'RightArrow', 10), 10);
    });
  });

  await test.case(불꽃심기, async () => {
    await test.step('첫 웨이브 시작 뒤 남은 악마 치우기', async () => {
      await verify('첫 웨이브가 시작된 상태가 된다', (await 웨이브1시작시각(game)) !== null, true, { blocker: true });
      await 눈사람남은악마치우기(game);
    });
    await test.step('빈 땅 앞으로 이동', async () => {
      const 판 = await 판화면.지금(game);
      await verify('고기가 5 이상인 상태로 표시된다', Number(await 판.고기글()) >= 5, true, { blocker: true });
      await verify('빈 땅 앞에 선다', await 자리로가서바라보기(game, 심기자리, 'RightArrow'), true, { blocker: true });
    });
    await test.step('심기 카드 연 채 X 키 입력', async () => {
      const 값 = await 카드열고심기(game);
      await verify('미리보기 자리에 불 꽃이 노출된다', 값.미리보기자리에불꽃, true);
      await verify('고기가 5 줄어든다', 값.고기앞 - 값.고기뒤, 5);
    });
  });

  await test.case(겹치는자리, async () => {
    await test.step('겹치는 자리 앞에서 대기', async () => {
      await verify('심긴 불 꽃이 1개로 표시된다', (await 불꽃들(game)).length, 1, { blocker: true });
    });
    await test.step('불 꽃과 겹치는 자리에서 X 키 입력', async () => {
      const 값 = await 카드열고심기(game);
      const 안심김 = await verify('식물이 심기지 않는다', 값.식물뒤 === 값.식물앞, true);
      const 고기그대로 = await verify('심기 전 고기 수가 유지된다', 값.고기뒤 === 값.고기앞, true);
      await verify('식물이 심기지 않고 고기가 그대로 표시된다', 안심김 && 고기그대로, true);
    });
  });

  await test.case(먹이기, async () => {
    await test.step('불 꽃에서 1칸 넘게 떨어지기', async () => {
      await 불꽃이없으면심기(game, 심기자리, 'RightArrow');
      await verify('불 꽃 옆 먹은 고기가 "0/5" 인 상태로 표시된다', await 먹은고기글읽기(game), '0/5', { blocker: true });
      await verify('불 꽃에 닿지 않은 상태가 된다', await 식물에서떨어지기(game, 2), false, { blocker: true });
    });
    await test.step('불 꽃에 닿지 않은 채 C 키 0.6초 입력', async () => {
      await verify('먹은 고기가 "0/5"로 표시된다', await C를누르고먹은고기글읽기(game), '0/5');
    });
    await test.step('불 꽃에 닿기', async () => {
      await verify('불 꽃에 닿은 상태가 된다', await 식물에닿기(game), true, { blocker: true });
    });
    await test.step('불 꽃 체력 80% 이상으로 치료', async () => {
      const 식물 = await 가까운식물(game);
      for (let i = 0; i < 3 && 식물 !== undefined; i++) {
        const 값 = await 식물값(game, 식물.주소);
        if (값.체력 >= 값.최대체력 * 0.8) break;
        await game.key('C', { duration: 0.6 });
        await 쉬기(300);
      }
    });
    await test.step('불 꽃에 닿은 채 C 키 0.6초 입력', async () => {
      await verify('먹은 고기가 "2/5"로 표시된다', await C를누르고먹은고기글읽기(game), '2/5');
    });
  });

  await test.case(회수, async () => {
    await test.step('불 꽃에 닿은 상태로 대기', async () => {
      await 불꽃이없으면심기(game, 심기자리, 'RightArrow');
      await verify('불 꽃에 닿은 상태가 된다', await 식물에닿기(game), true, { blocker: true });
      await verify('심기 카드 미리보기가 닫힌 상태로 표시된다', (await 미리보기(game)) === null, true, { blocker: true });
    });
    await test.step('F 키 입력', async () => {
      const 값 = await F로회수하기(game);
      await verify('불 꽃이 사라진다', 값.식물뒤 < 값.식물앞, true);
      await verify('고기가 5 늘어난다', 값.고기뒤 - 값.고기앞, 5);
    });
  });

  await test.case(루미먹이기, async () => {
    await test.step('남은 악마 다시 치우기', async () => {
      await 눈사람남은악마치우기(game);
    });
    await test.step('빈 땅에 불 꽃 심기', async () => {
      await verify('루미 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'LumiData', { blocker: true });
      await verify('빈 땅 앞에 선다', await 자리로가서바라보기(game, 심기자리, 'RightArrow'), true, { blocker: true });
      const 값 = await 카드열고심기(game);
      await verify('불 꽃이 심긴 상태로 표시된다', 값.식물뒤 - 값.식물앞, 1, { blocker: true });
    });
    await test.step('불 꽃에 다시 닿기', async () => {
      await verify('막 심은 불 꽃에 닿은 상태가 된다', await 식물에닿기(game), true, { blocker: true });
    });
    await test.step('루미로 C 키 0.6초 입력', async () => {
      await verify('먹은 고기가 "2/5"로 표시된다', await C를누르고먹은고기글읽기(game), '2/5');
    });
  });

  await test.case(루미치기, async () => {
    await test.step('심은 불 꽃 다시 회수', async () => {
      await 닿아서회수하기(game);
    });
    await test.step('루미로 Z 키 1회 입력', async () => {
      await verify('루미 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'LumiData', { blocker: true });
      const 값 = await 악마한대치기(game);
      await verify('악마 체력이 20 줄어든다', 값.준피해, 20);
      await verify('악마 머리 위에 피해 숫자가 노출된다', (await 첫피해숫자글(game, 3)) !== '', true);
    });
  });
});
