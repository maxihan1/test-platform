import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  맵에들어가있기,
  미리보기닫기,
  웨이브표기대,
  웨이브표읽기,
} from './helpers/case-tutorial.helper.js';
import { 튜토리얼에들어가기, 판에들어가기 } from './helpers/flow.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 열째입장 = defineCase({
  tcId: 'CGP-FN-755',
  name: '첫 맵을 클리어하지 않은 새 게임에서 열째 맵 「들쑥날쑥 해변 2」를 선택하고 Enter 를 누르면 스테이지가 열린다',
  platforms: ['windows'],
  precondition: ['첫 맵을 클리어하지 않은 새 게임이다'],
  params: null,
  expected: null,
});

const 열째웨이브표 = defineCase({
  tcId: 'CGP-FN-844',
  name: '열째 맵 「들쑥날쑥 해변 2」 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['열째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom5_2', 'wave:MonsterSpawner@BossRoom5_2 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(4),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(40),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('30 · 30 · 20 · 20'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 10 / 2웨이브 유령 12 · 빨간 악마 5 / 3웨이브 유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2 / 4웨이브 유령 17 · 원거리 악마 3 · 빨간 악마 6 / 5웨이브 유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4 / 6웨이브 유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5'),
  }),
});

const 튜토리얼웨이브표 = defineCase({
  tcId: 'CGP-FN-845',
  name: '튜토리얼 출현기를 읽으면 길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다',
  platforms: ['windows'],
  precondition: ['튜토리얼에 들어가 있다'],
  elements: ['wave:MonsterSpawner@Tutorial'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(1),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(15),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('15 · 10 · 10 · 10'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 20 · 빨간 악마 10'),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-033',
  name: '맵 표 4 — 열째 맵과 튜토리얼',
  platforms: ['windows'],
  precondition: [],
  cases: [열째입장, 열째웨이브표, 튜토리얼웨이브표],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(열째입장, async () => {
    await test.step('열째 맵 「들쑥날쑥 해변 2」를 선택하고 Enter 를 누른다', async () => {
      const 판 = await 판에들어가기(game, { 맵: '들쑥날쑥 해변 2' });
      await verify('스테이지가 열린다', await 판.열렸나(), true);
    });
  });

  await test.case(열째웨이브표, async ({ expected }) => {
    await test.step('열째 맵에 들어간다', async () => {
      await 맵에들어가있기(game, '들쑥날쑥 해변 2', 'BossRoom5_2');
    });
    await test.step('열째 맵 출현기의 웨이브 값을 확인한다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('열째 맵 길이 4개다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('열째 맵 카운트다운이 40초다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('열째 맵 길마다 시작 고기가 10이다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('열째 맵 웨이브 사이 쉬는 시간이 차례로 30 · 30 · 20 · 20초다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('열째 맵 1웨이브에 길마다 유령 10 이 나온다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 2웨이브에 길마다 유령 12 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 3웨이브에 길마다 유령 15 · 큰 유령 2 · 원거리 악마 3 · 빨간 악마 5 가 나온다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 4웨이브에 길마다 유령 17 · 원거리 악마 3 · 빨간 악마 6 이 나온다', 'wave:MonsterSpawner@BossRoom5_2 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 5웨이브에 길마다 유령 20 · 원거리 악마 5 · 빨간 악마 4 · 슬라임 2 가 나온다', 'wave:MonsterSpawner@BossRoom5_2 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 6웨이브에 길마다 유령 20 · 원거리 악마 8 · 빨간 악마 5 · 슬라임 4 가 나온다', 'wave:MonsterSpawner@BossRoom5_2 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', ok, true);
    });
  });

  await test.case(튜토리얼웨이브표, async ({ expected }) => {
    await test.step('튜토리얼에 들어간다', async () => {
      await 튜토리얼에들어가기(game);
      await verify('튜토리얼에 들어가 있다', await 화면.장면(), 'Tutorial', { blocker: true });
    });
    await test.step('튜토리얼 출현기의 웨이브 값을 확인한다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('튜토리얼 길이 1개다', 'wave:MonsterSpawner@Tutorial', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('튜토리얼 카운트다운이 15초다', 'wave:MonsterSpawner@Tutorial', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('튜토리얼 길마다 시작 고기가 10이다', 'wave:MonsterSpawner@Tutorial', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('튜토리얼 웨이브 사이 쉬는 시간이 차례로 15 · 10 · 10 · 10초다', 'wave:MonsterSpawner@Tutorial', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('튜토리얼 1웨이브에 길마다 유령 20 · 빨간 악마 10 이 나온다', 'wave:MonsterSpawner@Tutorial', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      await verify('길 수 · 카운트다운 · 시작 고기 · 쉬는 시간 · 웨이브마다 나오는 악마가 모두 맞다', ok, true);
    });
  });
});
