import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  단계카드까지,
  맵에들어가있기,
  미리보기닫기,
  새튜토리얼에들어가기,
  악마기대글,
  악마값글,
  악마표기대,
  악마표읽기,
  웨이브표기대,
  웨이브표읽기,
} from './helpers/case-tutorial.helper.js';
import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 열째입장 = defineCase({
  tcId: 'CGP-FN-755',
  name: '첫 맵을 깨지 않은 새 게임에서 열째 맵 「들쑥날쑥 해변 2」를 골라 Enter 를 치면 스테이지가 열린다',
  platforms: ['windows'],
  precondition: ['첫 맵을 깨지 않은 새 게임이다'],
  params: null,
  expected: null,
});

const 열째악마표 = defineCase({
  tcId: 'CGP-FN-833',
  name: '열째 맵 「들쑥날쑥 해변 2」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['열째 맵에 들어가 있다'],
  elements: ['monster:B5_2_Boss', 'monster:B5_2_MiddleBoss_Wave4', 'monster:B5_2_MonsterGhost_Wave1', 'monster:B5_2_MonsterGhost_Wave2', 'monster:B5_2_MonsterGhost_Wave3', 'monster:B5_2_MonsterGhost_Wave4', 'monster:B5_2_MonsterGhost_Wave5', 'monster:B5_2_MonsterGhost_Wave6', 'monster:B5_2_MonsterRangeDevil_Wave3', 'monster:B5_2_MonsterRangeDevil_Wave4', 'monster:B5_2_MonsterRangeDevil_Wave5', 'monster:B5_2_MonsterRangeDevil_Wave6', 'monster:B5_2_MonsterRedDevil_Wave2', 'monster:B5_2_MonsterRedDevil_Wave3', 'monster:B5_2_MonsterRedDevil_Wave4', 'monster:B5_2_MonsterRedDevil_Wave5', 'monster:B5_2_MonsterRedDevil_Wave6', 'monster:B5_2_MonsterSlime_Wave5', 'monster:B5_2_MonsterSlime_Wave6'],
  params: null,
  expected: z.object({
    악마표: z.string().describe('악마 표 — 「이름(열쇠) 체력 · 빠르기 · 공격 간격」을 「 / 」로 이은 글').default('보스 보스(B5_2_Boss) 체력 2750 · 빠르기 5 · 공격 간격 1 · 보스 / 4웨이브 보스 중간 보스(B5_2_MiddleBoss_Wave4) 체력 300 · 빠르기 5 · 공격 간격 1 · 중간 보스 / 1웨이브 유령(B5_2_MonsterGhost_Wave1) 체력 30 · 빠르기 3 · 공격 간격 2 / 2웨이브 유령(B5_2_MonsterGhost_Wave2) 체력 42 · 빠르기 4 · 공격 간격 2 / 3웨이브 유령(B5_2_MonsterGhost_Wave3) 체력 59 · 빠르기 4 · 공격 간격 2 / 4웨이브 유령(B5_2_MonsterGhost_Wave4) 체력 83 · 빠르기 5 · 공격 간격 2 / 5웨이브 유령(B5_2_MonsterGhost_Wave5) 체력 116 · 빠르기 5 · 공격 간격 2 / 6웨이브 유령(B5_2_MonsterGhost_Wave6) 체력 162 · 빠르기 5 · 공격 간격 2 / 3웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave3) 체력 70 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 4웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave4) 체력 98 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 5웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave5) 체력 137 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 6웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave6) 체력 192 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 2웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave2) 체력 28 · 빠르기 6 · 공격 간격 2 / 3웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave3) 체력 39 · 빠르기 6 · 공격 간격 2 / 4웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave4) 체력 55 · 빠르기 7 · 공격 간격 2 / 5웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave5) 체력 77 · 빠르기 7 · 공격 간격 2 / 6웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave6) 체력 108 · 빠르기 7 · 공격 간격 2 / 5웨이브 슬라임(B5_2_MonsterSlime_Wave5) 체력 140 · 빠르기 4 · 공격 간격 2 / 6웨이브 슬라임(B5_2_MonsterSlime_Wave6) 체력 200 · 빠르기 5 · 공격 간격 2'),
  }),
});

const 열째웨이브표 = defineCase({
  tcId: 'CGP-FN-844',
  name: '열째 맵 「들쑥날쑥 해변 2」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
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

const 튜토리얼악마표 = defineCase({
  tcId: 'CGP-FN-834',
  name: '튜토리얼 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['튜토리얼에 들어가 있다'],
  elements: ['monster:Tutorial_MonsterGhostBig_boss', 'monster:Tutorial_MonsterGhost_Stationary', 'monster:Tutorial_MonsterRedDevil'],
  params: null,
  expected: z.object({
    악마표: z.string().describe('악마 표 — 「이름(열쇠) 체력 · 빠르기 · 공격 간격」을 「 / 」로 이은 글').default('보스 큰 유령(Tutorial_MonsterGhostBig_boss) 체력 100 · 빠르기 4 · 공격 간격 2 · 보스 / 서 있는 악마(Tutorial_MonsterGhost_Stationary) 체력 60 · 빠르기 0 · 공격 간격 2 / 붉은 악마(Tutorial_MonsterRedDevil) 체력 20 · 빠르기 6 · 공격 간격 2'),
  }),
});

const 튜토리얼웨이브표 = defineCase({
  tcId: 'CGP-FN-845',
  name: '튜토리얼 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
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
  cases: [열째입장, 열째악마표, 열째웨이브표, 튜토리얼악마표, 튜토리얼웨이브표],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(열째입장, async () => {
    await test.step('열째 맵 「들쑥날쑥 해변 2」를 고르고 Enter 를 친다', async () => {
      const 판 = await 판에들어가기(game, { 맵: '들쑥날쑥 해변 2' });
      await verify('첫 맵을 깨지 않은 새 게임에서 열째 맵 「들쑥날쑥 해변 2」를 골라 Enter 를 치면 스테이지가 열린다', await 판.열렸나(), true);
    });
  });

  await test.case(열째악마표, async ({ expected }) => {
    await test.step('열째 맵에 들어가는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '들쑥날쑥 해변 2', 'BossRoom5_2');
      await verify('열째 맵에 들어가 있다', await 지금장면(game), 'BossRoom5_2', { blocker: true });
    });
    await test.step('열째 맵 악마 값을 읽는다', async () => {
      const 읽음 = await 악마표읽기(game);
      const 기대 = 악마표기대(expected.악마표);
      let ok = true;
      ok = (await verify.element('보스 보스(B5_2_Boss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_Boss', 악마값글(읽음, 'B5_2_Boss'), 악마기대글(기대, 'B5_2_Boss'))) && ok;
      ok = (await verify.element('4웨이브 보스 중간 보스(B5_2_MiddleBoss_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MiddleBoss_Wave4', 악마값글(읽음, 'B5_2_MiddleBoss_Wave4'), 악마기대글(기대, 'B5_2_MiddleBoss_Wave4'))) && ok;
      ok = (await verify.element('1웨이브 유령(B5_2_MonsterGhost_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterGhost_Wave1', 악마값글(읽음, 'B5_2_MonsterGhost_Wave1'), 악마기대글(기대, 'B5_2_MonsterGhost_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 유령(B5_2_MonsterGhost_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterGhost_Wave2', 악마값글(읽음, 'B5_2_MonsterGhost_Wave2'), 악마기대글(기대, 'B5_2_MonsterGhost_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 유령(B5_2_MonsterGhost_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterGhost_Wave3', 악마값글(읽음, 'B5_2_MonsterGhost_Wave3'), 악마기대글(기대, 'B5_2_MonsterGhost_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 유령(B5_2_MonsterGhost_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterGhost_Wave4', 악마값글(읽음, 'B5_2_MonsterGhost_Wave4'), 악마기대글(기대, 'B5_2_MonsterGhost_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 유령(B5_2_MonsterGhost_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterGhost_Wave5', 악마값글(읽음, 'B5_2_MonsterGhost_Wave5'), 악마기대글(기대, 'B5_2_MonsterGhost_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 유령(B5_2_MonsterGhost_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterGhost_Wave6', 악마값글(읽음, 'B5_2_MonsterGhost_Wave6'), 악마기대글(기대, 'B5_2_MonsterGhost_Wave6'))) && ok;
      ok = (await verify.element('3웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRangeDevil_Wave3', 악마값글(읽음, 'B5_2_MonsterRangeDevil_Wave3'), 악마기대글(기대, 'B5_2_MonsterRangeDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRangeDevil_Wave4', 악마값글(읽음, 'B5_2_MonsterRangeDevil_Wave4'), 악마기대글(기대, 'B5_2_MonsterRangeDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRangeDevil_Wave5', 악마값글(읽음, 'B5_2_MonsterRangeDevil_Wave5'), 악마기대글(기대, 'B5_2_MonsterRangeDevil_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 원거리 악마(B5_2_MonsterRangeDevil_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRangeDevil_Wave6', 악마값글(읽음, 'B5_2_MonsterRangeDevil_Wave6'), 악마기대글(기대, 'B5_2_MonsterRangeDevil_Wave6'))) && ok;
      ok = (await verify.element('2웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRedDevil_Wave2', 악마값글(읽음, 'B5_2_MonsterRedDevil_Wave2'), 악마기대글(기대, 'B5_2_MonsterRedDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRedDevil_Wave3', 악마값글(읽음, 'B5_2_MonsterRedDevil_Wave3'), 악마기대글(기대, 'B5_2_MonsterRedDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRedDevil_Wave4', 악마값글(읽음, 'B5_2_MonsterRedDevil_Wave4'), 악마기대글(기대, 'B5_2_MonsterRedDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRedDevil_Wave5', 악마값글(읽음, 'B5_2_MonsterRedDevil_Wave5'), 악마기대글(기대, 'B5_2_MonsterRedDevil_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 붉은 악마(B5_2_MonsterRedDevil_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterRedDevil_Wave6', 악마값글(읽음, 'B5_2_MonsterRedDevil_Wave6'), 악마기대글(기대, 'B5_2_MonsterRedDevil_Wave6'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B5_2_MonsterSlime_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterSlime_Wave5', 악마값글(읽음, 'B5_2_MonsterSlime_Wave5'), 악마기대글(기대, 'B5_2_MonsterSlime_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 슬라임(B5_2_MonsterSlime_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_2_MonsterSlime_Wave6', 악마값글(읽음, 'B5_2_MonsterSlime_Wave6'), 악마기대글(기대, 'B5_2_MonsterSlime_Wave6'))) && ok;
      await verify('열째 맵 「들쑥날쑥 해변 2」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', ok, true);
    });
  });

  await test.case(열째웨이브표, async ({ expected }) => {
    await test.step('열째 맵에 들어가 있는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '들쑥날쑥 해변 2', 'BossRoom5_2');
    });
    await test.step('열째 맵 출현기 웨이브 값을 읽는다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('열째 맵 웨이브 표의 길 수가 기대값과 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('열째 맵 웨이브 표의 카운트다운 초가 기대값과 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('열째 맵 웨이브 표의 길마다 시작 고기가 기대값과 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('열째 맵 웨이브 표의 쉬는 시간이 기대값과 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('열째 맵 1웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 2웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 3웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom5_2', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 4웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom5_2 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 5웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom5_2 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('열째 맵 6웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom5_2 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      await verify('열째 맵 「들쑥날쑥 해변 2」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', ok, true);
    });
  });

  await test.case(튜토리얼악마표, async ({ expected }) => {
    await test.step('튜토리얼에 새로 들어가는 것을 준비한다', async () => {
      await 새튜토리얼에들어가기(game);
      await 단계카드까지(game, 'AttackDevil');
      await verify('튜토리얼에 들어가 있다', await 화면.열렸나(), true, { blocker: true });
    });
    await test.step('튜토리얼 악마 값을 읽는다', async () => {
      const 읽음 = await 악마표읽기(game, ['Tutorial_MonsterGhostBig_boss', 'Tutorial_MonsterGhost_Stationary', 'Tutorial_MonsterRedDevil']);
      const 기대 = 악마표기대(expected.악마표);
      let ok = true;
      ok = (await verify.element('보스 큰 유령(Tutorial_MonsterGhostBig_boss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:Tutorial_MonsterGhostBig_boss', 악마값글(읽음, 'Tutorial_MonsterGhostBig_boss'), 악마기대글(기대, 'Tutorial_MonsterGhostBig_boss'))) && ok;
      ok = (await verify.element('서 있는 악마(Tutorial_MonsterGhost_Stationary)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:Tutorial_MonsterGhost_Stationary', 악마값글(읽음, 'Tutorial_MonsterGhost_Stationary'), 악마기대글(기대, 'Tutorial_MonsterGhost_Stationary'))) && ok;
      ok = (await verify.element('붉은 악마(Tutorial_MonsterRedDevil)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:Tutorial_MonsterRedDevil', 악마값글(읽음, 'Tutorial_MonsterRedDevil'), 악마기대글(기대, 'Tutorial_MonsterRedDevil'))) && ok;
      await verify('튜토리얼 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', ok, true);
    });
  });

  await test.case(튜토리얼웨이브표, async ({ expected }) => {
    await test.step('튜토리얼에 들어가 있는 것을 준비한다', async () => {
      await 화면.열렸나();
    });
    await test.step('튜토리얼 출현기 웨이브 값을 읽는다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('튜토리얼 웨이브 표의 길 수가 기대값과 같다', 'wave:MonsterSpawner@Tutorial', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('튜토리얼 웨이브 표의 카운트다운 초가 기대값과 같다', 'wave:MonsterSpawner@Tutorial', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('튜토리얼 웨이브 표의 길마다 시작 고기가 기대값과 같다', 'wave:MonsterSpawner@Tutorial', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('튜토리얼 웨이브 표의 쉬는 시간이 기대값과 같다', 'wave:MonsterSpawner@Tutorial', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('튜토리얼 1웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@Tutorial', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      await verify('튜토리얼 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', ok, true);
    });
  });
});
