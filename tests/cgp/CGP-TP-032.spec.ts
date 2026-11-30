import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  맵에들어가있기,
  미리보기닫기,
  웨이브표기대,
  웨이브표읽기,
} from './helpers/case-tutorial.helper.js';

const 일곱째웨이브표 = defineCase({
  tcId: 'CGP-FN-841',
  name: '일곱째 맵 「들쑥날쑥 해변」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['일곱째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom5', 'wave:MonsterSpawner@BossRoom5 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(2),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(40),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('30 · 30 · 20 · 20'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 20 · 원거리 악마 5 · 빨간 악마 5 / 2웨이브 유령 25 · 원거리 악마 10 · 슬라임 5 · 빨간 악마 5 / 3웨이브 유령 30 · 원거리 악마 15 · 빨간 악마 10 · 슬라임 8 · 코브라 2 / 4웨이브 유령 30 · 큰 유령 5 · 원거리 악마 20 · 슬라임 10 · 빨간 악마 15 / 5웨이브 유령 35 · 원거리 악마 15 · 빨간 악마 10 · 큰 유령 7 · 미믹 5 · 슬라임 12 / 6웨이브 유령 30 · 원거리 악마 10 · 빨간 악마 10 · 큰 유령 10 · 미믹 10 · 슬라임 12'),
  }),
});

const 여덟째웨이브표 = defineCase({
  tcId: 'CGP-FN-842',
  name: '여덟째 맵 「고양이 마을 2」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['여덟째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom1_2', 'wave:MonsterSpawner@BossRoom1_2 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(3),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(50),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('50 · 40 · 30 · 30'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 20 · 원거리 악마 5 · 빨간 악마 5 / 2웨이브 유령 25 · 빨간 악마 5 · 원거리 악마 10 · 슬라임 5 / 3웨이브 유령 30 · 빨간 악마 10 · 원거리 악마 15 · 슬라임 8 · 코브라 2 / 4웨이브 유령 30 · 빨간 악마 15 · 원거리 악마 20 · 슬라임 10 · 큰 유령 5 / 5웨이브 유령 35 · 빨간 악마 10 · 원거리 악마 15 · 슬라임 12 · 미믹 5 · 큰 유령 7 / 6웨이브 유령 30 · 빨간 악마 10 · 원거리 악마 10 · 슬라임 12 · 미믹 10 · 큰 유령 10'),
  }),
});

const 아홉째웨이브표 = defineCase({
  tcId: 'CGP-FN-843',
  name: '아홉째 맵 「고요한 유적지 2」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['아홉째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom4_2', 'wave:MonsterSpawner@BossRoom4_2 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(4),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(50),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('50 · 40 · 30 · 30'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 15 · 원거리 악마 5 · 빨간 악마 3 / 2웨이브 유령 20 · 원거리 악마 10 · 빨간 악마 5 · 슬라임 2 / 3웨이브 유령 15 · 원거리 악마 5 · 빨간 악마 5 · 슬라임 3 · 미믹 1 · 코브라 1 / 4웨이브 유령 15 · 빨간 악마 5 · 원거리 악마 10 · 슬라임 5 · 미믹 3 · 큰 유령 1 / 5웨이브 유령 10 · 빨간 악마 7 · 원거리 악마 5 · 큰 유령 2 · 미믹 5 · 슬라임 7 / 6웨이브 코브라 5 / 7웨이브 유령 5 · 빨간 악마 5 · 원거리 악마 3 · 큰 유령 3 · 미믹 7 · 슬라임 10'),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-032',
  name: '맵 표 3 — 일곱째 · 여덟째 · 아홉째 맵',
  platforms: ['windows'],
  precondition: [],
  cases: [일곱째웨이브표, 여덟째웨이브표, 아홉째웨이브표],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(일곱째웨이브표, async ({ expected }) => {
    await test.step('일곱째 맵에 들어간다', async () => {
      await 맵에들어가있기(game, '들쑥날쑥 해변', 'BossRoom5');
    });
    await test.step('일곱째 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('일곱째 맵 길이 2개다', 'wave:MonsterSpawner@BossRoom5', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('일곱째 맵 카운트다운이 40초다', 'wave:MonsterSpawner@BossRoom5', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('일곱째 맵 길마다 시작 고기가 10이다', 'wave:MonsterSpawner@BossRoom5', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('일곱째 맵 웨이브 사이 쉬는 시간이 차례로 30 · 30 · 20 · 20초다', 'wave:MonsterSpawner@BossRoom5', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('일곱째 맵 1웨이브에 길마다 유령 20 · 원거리 악마 5 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom5', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('일곱째 맵 2웨이브에 길마다 유령 25 · 원거리 악마 10 · 빨간 악마 5 · 슬라임 5 가 나온다', 'wave:MonsterSpawner@BossRoom5', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('일곱째 맵 3웨이브에 길마다 유령 30 · 원거리 악마 15 · 빨간 악마 10 · 슬라임 8 · 코브라 2 가 나온다', 'wave:MonsterSpawner@BossRoom5', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('일곱째 맵 4웨이브에 길마다 유령 30 · 큰 유령 5 · 원거리 악마 20 · 빨간 악마 15 · 슬라임 10 이 나온다', 'wave:MonsterSpawner@BossRoom5 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('일곱째 맵 5웨이브에 길마다 유령 35 · 큰 유령 7 · 원거리 악마 15 · 빨간 악마 10 · 슬라임 12 · 미믹 5 가 나온다', 'wave:MonsterSpawner@BossRoom5 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('일곱째 맵 6웨이브에 길마다 유령 30 · 큰 유령 10 · 원거리 악마 10 · 빨간 악마 10 · 슬라임 12 · 미믹 10 이 나온다', 'wave:MonsterSpawner@BossRoom5 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', ok, true);
    });
  });

  await test.case(여덟째웨이브표, async ({ expected }) => {
    await test.step('여덟째 맵에 들어간다', async () => {
      await 맵에들어가있기(game, '고양이 마을 2', 'BossRoom1_2');
    });
    await test.step('여덟째 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('여덟째 맵 길이 3개다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('여덟째 맵 카운트다운이 50초다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('여덟째 맵 길마다 시작 고기가 10이다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('여덟째 맵 웨이브 사이 쉬는 시간이 차례로 50 · 40 · 30 · 30초다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('여덟째 맵 1웨이브에 길마다 유령 20 · 원거리 악마 5 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여덟째 맵 2웨이브에 길마다 유령 25 · 원거리 악마 10 · 빨간 악마 5 · 슬라임 5 가 나온다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여덟째 맵 3웨이브에 길마다 유령 30 · 원거리 악마 15 · 빨간 악마 10 · 슬라임 8 · 코브라 2 가 나온다', 'wave:MonsterSpawner@BossRoom1_2', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여덟째 맵 4웨이브에 길마다 유령 30 · 큰 유령 5 · 원거리 악마 20 · 빨간 악마 15 · 슬라임 10 이 나온다', 'wave:MonsterSpawner@BossRoom1_2 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여덟째 맵 5웨이브에 길마다 유령 35 · 큰 유령 7 · 원거리 악마 15 · 빨간 악마 10 · 슬라임 12 · 미믹 5 가 나온다', 'wave:MonsterSpawner@BossRoom1_2 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여덟째 맵 6웨이브에 길마다 유령 30 · 큰 유령 10 · 원거리 악마 10 · 빨간 악마 10 · 슬라임 12 · 미믹 10 이 나온다', 'wave:MonsterSpawner@BossRoom1_2 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', ok, true);
    });
  });

  await test.case(아홉째웨이브표, async ({ expected }) => {
    await test.step('아홉째 맵에 들어간다', async () => {
      await 맵에들어가있기(game, '고요한 유적지 2', 'BossRoom4_2');
    });
    await test.step('아홉째 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('아홉째 맵 길이 4개다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('아홉째 맵 카운트다운이 50초다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('아홉째 맵 길마다 시작 고기가 10이다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('아홉째 맵 웨이브 사이 쉬는 시간이 차례로 50 · 40 · 30 · 30초다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('아홉째 맵 1웨이브에 길마다 유령 15 · 원거리 악마 5 · 빨간 악마 3 이 나온다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('아홉째 맵 2웨이브에 길마다 유령 20 · 원거리 악마 10 · 빨간 악마 5 · 슬라임 2 가 나온다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('아홉째 맵 3웨이브에 길마다 유령 15 · 원거리 악마 5 · 빨간 악마 5 · 슬라임 3 · 미믹 1 · 코브라 1 이 나온다', 'wave:MonsterSpawner@BossRoom4_2', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('아홉째 맵 4웨이브에 길마다 유령 15 · 큰 유령 1 · 원거리 악마 10 · 빨간 악마 5 · 슬라임 5 · 미믹 3 이 나온다', 'wave:MonsterSpawner@BossRoom4_2 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('아홉째 맵 5웨이브에 길마다 유령 10 · 큰 유령 2 · 원거리 악마 5 · 빨간 악마 7 · 슬라임 7 · 미믹 5 가 나온다', 'wave:MonsterSpawner@BossRoom4_2 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('아홉째 맵 6웨이브에 길마다 코브라 5 가 나온다', 'wave:MonsterSpawner@BossRoom4_2 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('아홉째 맵 7웨이브에 길마다 유령 5 · 큰 유령 3 · 원거리 악마 3 · 빨간 악마 5 · 슬라임 10 · 미믹 7 이 나온다', 'wave:MonsterSpawner@BossRoom4_2 2', 웨이브.웨이브들[6] ?? '읽지 못함', 웨이브기대[6] ?? '기대 표에 없음')) && ok;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', ok, true);
    });
  });
});
