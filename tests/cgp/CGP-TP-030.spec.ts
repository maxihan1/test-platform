import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  미리보기닫기,
  시작고기읽기,
  쉬는시간표,
  웨이브글정렬,
  웨이브표,
  출현기값,
} from './helpers/case-plant.helper.js';
import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';

const 첫웨이브 = defineCase({
  tcId: 'CGP-FN-835',
  name: '첫 맵 「소심한 눈사람」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['첫 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom3'],
  params: null,
  expected: null,
});

const 둘째웨이브 = defineCase({
  tcId: 'CGP-FN-836',
  name: '둘째 맵 「메리 크리스마스」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['둘째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom3_2'],
  params: null,
  expected: null,
});

const 셋째웨이브 = defineCase({
  tcId: 'CGP-FN-837',
  name: '셋째 맵 「가을 밤의 허수아비」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['셋째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom2'],
  params: null,
  expected: null,
});

const 셋째시작고기 = defineCase({
  tcId: 'CGP-FN-753',
  name: '셋째 맵에 들어가면 시작 고기가 그 맵의 악마 길 수 × 10 이다',
  platforms: ['windows'],
  precondition: ['셋째 맵에 들어가 고기를 아직 쓰지 않았다'],
  params: null,
  expected: z.object({
    길당고기: z.number().describe('길 하나마다 주는 시작 고기').default(10),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-030',
  name: '맵 표 1 — 첫째 · 둘째 · 셋째 맵',
  platforms: ['windows'],
  precondition: [],
  cases: [첫웨이브, 둘째웨이브, 셋째웨이브, 셋째시작고기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(첫웨이브, async () => {
    await test.step('첫 맵 「소심한 눈사람」에 들어간다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3') await 판에들어가기(game, { 맵: '소심한 눈사람' });
      await verify('첫 맵에 들어가 있다', await 지금장면(game), 'BossRoom3', { blocker: true });
    });
    await test.step('첫 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 카운트다운 = await 출현기값(game, 'PreTime');
      const 길당고기 = await 출현기값(game, 'StartMeatPerLane');
      const 쉬는시간 = (await 쉬는시간표(game)).join(' · ');
      const 줄 = await 웨이브표(game);
      let 같음 = true;
      같음 = (await verify.element('첫 맵 길이 2개다', 'wave:MonsterSpawner@BossRoom3', 길수, 2)) && 같음;
      같음 = (await verify.element('첫 맵 카운트다운이 15초다', 'wave:MonsterSpawner@BossRoom3', 카운트다운, 15)) && 같음;
      같음 = (await verify.element('첫 맵 길마다 시작 고기가 10 이다', 'wave:MonsterSpawner@BossRoom3', 길당고기, 10)) && 같음;
      같음 = (await verify.element('첫 맵 쉬는 시간이 차례로 15 · 10 · 10 · 10초다', 'wave:MonsterSpawner@BossRoom3', 쉬는시간, '15 · 10 · 10 · 10')) && 같음;
      같음 = (await verify.element('첫 맵 1웨이브에 길마다 유령 15 가 나온다', 'wave:MonsterSpawner@BossRoom3', 줄[0], 웨이브글정렬('유령 15'))) && 같음;
      같음 = (await verify.element('첫 맵 2웨이브에 길마다 유령 20 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom3', 줄[1], 웨이브글정렬('유령 20 · 빨간 악마 5'))) && 같음;
      같음 = (await verify.element('첫 맵 3웨이브에 길마다 유령 25 · 빨간 악마 10 이 나온다', 'wave:MonsterSpawner@BossRoom3', 줄[2], 웨이브글정렬('유령 25 · 빨간 악마 10'))) && 같음;
      같음 = (await verify.element('첫 맵 4웨이브에 길마다 유령 30 · 빨간 악마 13 이 나온다', 'wave:MonsterSpawner@BossRoom3', 줄[3], 웨이브글정렬('유령 30 · 빨간 악마 13'))) && 같음;
      같음 = (await verify.element('첫 맵 5웨이브에 길마다 유령 35 · 빨간 악마 15 가 나온다', 'wave:MonsterSpawner@BossRoom3', 줄[4], 웨이브글정렬('유령 35 · 빨간 악마 15'))) && 같음;
      같음 = (await verify.element('첫 맵 6웨이브에 길마다 유령 40 · 빨간 악마 20 이 나온다', 'wave:MonsterSpawner@BossRoom3', 줄[5], 웨이브글정렬('유령 40 · 빨간 악마 20'))) && 같음;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', 같음, true);
    });
  });

  await test.case(둘째웨이브, async () => {
    await test.step('둘째 맵 「메리 크리스마스」에 들어간다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3_2') await 판에들어가기(game, { 맵: '메리 크리스마스' });
      await verify('둘째 맵에 들어가 있다', await 지금장면(game), 'BossRoom3_2', { blocker: true });
    });
    await test.step('둘째 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 카운트다운 = await 출현기값(game, 'PreTime');
      const 길당고기 = await 출현기값(game, 'StartMeatPerLane');
      const 쉬는시간 = (await 쉬는시간표(game)).join(' · ');
      const 줄 = await 웨이브표(game);
      let 같음 = true;
      같음 = (await verify.element('둘째 맵 길이 2개다', 'wave:MonsterSpawner@BossRoom3_2', 길수, 2)) && 같음;
      같음 = (await verify.element('둘째 맵 카운트다운이 30초다', 'wave:MonsterSpawner@BossRoom3_2', 카운트다운, 30)) && 같음;
      같음 = (await verify.element('둘째 맵 길마다 시작 고기가 10 이다', 'wave:MonsterSpawner@BossRoom3_2', 길당고기, 10)) && 같음;
      같음 = (await verify.element('둘째 맵 쉬는 시간이 차례로 30 · 25 · 20 · 20초다', 'wave:MonsterSpawner@BossRoom3_2', 쉬는시간, '30 · 25 · 20 · 20')) && 같음;
      같음 = (await verify.element('둘째 맵 1웨이브에 길마다 유령 10 이 나온다', 'wave:MonsterSpawner@BossRoom3_2', 줄[0], 웨이브글정렬('유령 10'))) && 같음;
      같음 = (await verify.element('둘째 맵 2웨이브에 길마다 유령 12 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom3_2', 줄[1], 웨이브글정렬('유령 12 · 빨간 악마 5'))) && 같음;
      같음 = (await verify.element('둘째 맵 3웨이브에 길마다 유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2 가 나온다', 'wave:MonsterSpawner@BossRoom3_2', 줄[2], 웨이브글정렬('유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2'))) && 같음;
      같음 = (await verify.element('둘째 맵 4웨이브에 길마다 유령 17 · 원거리 악마 3 · 빨간 악마 6 이 나온다', 'wave:MonsterSpawner@BossRoom3_2', 줄[3], 웨이브글정렬('유령 17 · 원거리 악마 3 · 빨간 악마 6'))) && 같음;
      같음 = (await verify.element('둘째 맵 5웨이브에 길마다 유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4 가 나온다', 'wave:MonsterSpawner@BossRoom3_2', 줄[4], 웨이브글정렬('유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4'))) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브에 길마다 유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom3_2', 줄[5], 웨이브글정렬('유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5'))) && 같음;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', 같음, true);
    });
  });

  await test.case(셋째웨이브, async () => {
    await test.step('셋째 맵 「가을 밤의 허수아비」에 들어간다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom2') await 판에들어가기(game, { 맵: '가을 밤의 허수아비' });
      await verify('셋째 맵에 들어가 있다', await 지금장면(game), 'BossRoom2', { blocker: true });
    });
    await test.step('셋째 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 카운트다운 = await 출현기값(game, 'PreTime');
      const 길당고기 = await 출현기값(game, 'StartMeatPerLane');
      const 쉬는시간 = (await 쉬는시간표(game)).join(' · ');
      const 줄 = await 웨이브표(game);
      let 같음 = true;
      같음 = (await verify.element('셋째 맵 길이 3개다', 'wave:MonsterSpawner@BossRoom2', 길수, 3)) && 같음;
      같음 = (await verify.element('셋째 맵 카운트다운이 40초다', 'wave:MonsterSpawner@BossRoom2', 카운트다운, 40)) && 같음;
      같음 = (await verify.element('셋째 맵 길마다 시작 고기가 10 이다', 'wave:MonsterSpawner@BossRoom2', 길당고기, 10)) && 같음;
      같음 = (await verify.element('셋째 맵 쉬는 시간이 차례로 30 · 30 · 20 · 20초다', 'wave:MonsterSpawner@BossRoom2', 쉬는시간, '30 · 30 · 20 · 20')) && 같음;
      같음 = (await verify.element('셋째 맵 1웨이브에 길마다 유령 10 이 나온다', 'wave:MonsterSpawner@BossRoom2', 줄[0], 웨이브글정렬('유령 10'))) && 같음;
      같음 = (await verify.element('셋째 맵 2웨이브에 길마다 유령 12 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom2', 줄[1], 웨이브글정렬('유령 12 · 빨간 악마 5'))) && 같음;
      같음 = (await verify.element('셋째 맵 3웨이브에 길마다 유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2 가 나온다', 'wave:MonsterSpawner@BossRoom2', 줄[2], 웨이브글정렬('유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2'))) && 같음;
      같음 = (await verify.element('셋째 맵 4웨이브에 길마다 유령 17 · 원거리 악마 3 · 빨간 악마 6 이 나온다', 'wave:MonsterSpawner@BossRoom2', 줄[3], 웨이브글정렬('유령 17 · 원거리 악마 3 · 빨간 악마 6'))) && 같음;
      같음 = (await verify.element('셋째 맵 5웨이브에 길마다 유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4 가 나온다', 'wave:MonsterSpawner@BossRoom2', 줄[4], 웨이브글정렬('유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4'))) && 같음;
      같음 = (await verify.element('셋째 맵 6웨이브에 길마다 유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom2', 줄[5], 웨이브글정렬('유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5'))) && 같음;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', 같음, true);
    });
  });

  await test.case(셋째시작고기, async ({ expected }) => {
    await test.step('셋째 맵에서 시작 고기와 악마 길 수를 확인한다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 시작고기 = await 시작고기읽기(game);
      await verify('시작 고기가 그 맵의 악마 길 수 × 10 이다', 시작고기, 길수 * expected.길당고기);
    });
  });
});
