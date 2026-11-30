import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 카드넘기고과제시작까지, 단계카드까지, 새튜토리얼에들어가기 } from './helpers/case-tutorial.helper.js';
import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { type 악마값, 악마값글, 웨이브넘기며악마읽기, 켜진악마값읽기, 풀악마읽기 } from './helpers/pool-read.helper.js';
import type { 튜토리얼화면 } from './pages/tutorial.page.js';

const 열째맵 = defineCase({
  tcId: 'CGP-FN-601',
  name: '열째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 열째 맵 악마 19종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['열째 맵 「들쑥날쑥 해변 2」 스테이지가 열려 있다'],
  elements: ['monster:B5_2_Boss', 'monster:B5_2_MiddleBoss_Wave4', 'monster:B5_2_MonsterGhost_Wave1', 'monster:B5_2_MonsterGhost_Wave2', 'monster:B5_2_MonsterGhost_Wave3', 'monster:B5_2_MonsterGhost_Wave4', 'monster:B5_2_MonsterGhost_Wave5', 'monster:B5_2_MonsterGhost_Wave6', 'monster:B5_2_MonsterRangeDevil_Wave3', 'monster:B5_2_MonsterRangeDevil_Wave4', 'monster:B5_2_MonsterRangeDevil_Wave5', 'monster:B5_2_MonsterRangeDevil_Wave6', 'monster:B5_2_MonsterRedDevil_Wave2', 'monster:B5_2_MonsterRedDevil_Wave3', 'monster:B5_2_MonsterRedDevil_Wave4', 'monster:B5_2_MonsterRedDevil_Wave5', 'monster:B5_2_MonsterRedDevil_Wave6', 'monster:B5_2_MonsterSlime_Wave5', 'monster:B5_2_MonsterSlime_Wave6'],
  params: null,
  expected: null,
});

const 튜토리얼악마 = defineCase({
  tcId: 'CGP-FN-604',
  name: '튜토리얼 「공격」 과제까지 가며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 튜토리얼 악마 3종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['튜토리얼이 열려 있다'],
  elements: ['monster:Tutorial_MonsterGhostBig_boss', 'monster:Tutorial_MonsterGhost_Stationary', 'monster:Tutorial_MonsterRedDevil'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-044',
  name: '맵 악마 표 4 — 열째 맵과 튜토리얼',
  platforms: ['windows'],
  precondition: [],
  cases: [열째맵, 튜토리얼악마],
});

test(procedure, async ({ game }) => {
  await test.case(열째맵, async () => {
    await test.step('열째 맵 「들쑥날쑥 해변 2」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '들쑥날쑥 해변 2' });
      await verify('열째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom5_2', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('열째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom5_2', ['B5_2_Boss', 'B5_2_MiddleBoss_Wave4', 'B5_2_MonsterGhost_Wave1', 'B5_2_MonsterGhost_Wave2', 'B5_2_MonsterGhost_Wave3', 'B5_2_MonsterGhost_Wave4', 'B5_2_MonsterGhost_Wave5', 'B5_2_MonsterGhost_Wave6', 'B5_2_MonsterRangeDevil_Wave3', 'B5_2_MonsterRangeDevil_Wave4', 'B5_2_MonsterRangeDevil_Wave5', 'B5_2_MonsterRangeDevil_Wave6', 'B5_2_MonsterRedDevil_Wave2', 'B5_2_MonsterRedDevil_Wave3', 'B5_2_MonsterRedDevil_Wave4', 'B5_2_MonsterRedDevil_Wave5', 'B5_2_MonsterRedDevil_Wave6', 'B5_2_MonsterSlime_Wave5', 'B5_2_MonsterSlime_Wave6']);
    });
    await test.step('열째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('열째 맵 보스 값은 체력 2750 · 속도 5 · 공격 간격 1 다', 'monster:B5_2_Boss', 악마값글(표.get('B5_2_Boss')), '체력 2750 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('열째 맵 4웨이브 중간 보스 값은 체력 300 · 속도 5 · 공격 간격 1 다', 'monster:B5_2_MiddleBoss_Wave4', 악마값글(표.get('B5_2_MiddleBoss_Wave4')), '체력 300 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('열째 맵 1웨이브 유령 값은 체력 30 · 속도 3 · 공격 간격 2 다', 'monster:B5_2_MonsterGhost_Wave1', 악마값글(표.get('B5_2_MonsterGhost_Wave1')), '체력 30 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 2웨이브 유령 값은 체력 42 · 속도 4 · 공격 간격 2 다', 'monster:B5_2_MonsterGhost_Wave2', 악마값글(표.get('B5_2_MonsterGhost_Wave2')), '체력 42 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 3웨이브 유령 값은 체력 59 · 속도 4 · 공격 간격 2 다', 'monster:B5_2_MonsterGhost_Wave3', 악마값글(표.get('B5_2_MonsterGhost_Wave3')), '체력 59 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 4웨이브 유령 값은 체력 83 · 속도 5 · 공격 간격 2 다', 'monster:B5_2_MonsterGhost_Wave4', 악마값글(표.get('B5_2_MonsterGhost_Wave4')), '체력 83 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 5웨이브 유령 값은 체력 116 · 속도 5 · 공격 간격 2 다', 'monster:B5_2_MonsterGhost_Wave5', 악마값글(표.get('B5_2_MonsterGhost_Wave5')), '체력 116 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 6웨이브 유령 값은 체력 162 · 속도 5 · 공격 간격 2 다', 'monster:B5_2_MonsterGhost_Wave6', 악마값글(표.get('B5_2_MonsterGhost_Wave6')), '체력 162 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 3웨이브 원거리 악마 값은 체력 70 · 속도 3 · 공격 간격 2 다', 'monster:B5_2_MonsterRangeDevil_Wave3', 악마값글(표.get('B5_2_MonsterRangeDevil_Wave3')), '체력 70 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 4웨이브 원거리 악마 값은 체력 98 · 속도 4 · 공격 간격 2 다', 'monster:B5_2_MonsterRangeDevil_Wave4', 악마값글(표.get('B5_2_MonsterRangeDevil_Wave4')), '체력 98 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 5웨이브 원거리 악마 값은 체력 137 · 속도 4 · 공격 간격 2 다', 'monster:B5_2_MonsterRangeDevil_Wave5', 악마값글(표.get('B5_2_MonsterRangeDevil_Wave5')), '체력 137 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 6웨이브 원거리 악마 값은 체력 192 · 속도 4 · 공격 간격 2 다', 'monster:B5_2_MonsterRangeDevil_Wave6', 악마값글(표.get('B5_2_MonsterRangeDevil_Wave6')), '체력 192 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 2웨이브 붉은 악마 값은 체력 28 · 속도 6 · 공격 간격 2 다', 'monster:B5_2_MonsterRedDevil_Wave2', 악마값글(표.get('B5_2_MonsterRedDevil_Wave2')), '체력 28 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 3웨이브 붉은 악마 값은 체력 39 · 속도 6 · 공격 간격 2 다', 'monster:B5_2_MonsterRedDevil_Wave3', 악마값글(표.get('B5_2_MonsterRedDevil_Wave3')), '체력 39 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 4웨이브 붉은 악마 값은 체력 55 · 속도 7 · 공격 간격 2 다', 'monster:B5_2_MonsterRedDevil_Wave4', 악마값글(표.get('B5_2_MonsterRedDevil_Wave4')), '체력 55 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 5웨이브 붉은 악마 값은 체력 77 · 속도 7 · 공격 간격 2 다', 'monster:B5_2_MonsterRedDevil_Wave5', 악마값글(표.get('B5_2_MonsterRedDevil_Wave5')), '체력 77 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 6웨이브 붉은 악마 값은 체력 108 · 속도 7 · 공격 간격 2 다', 'monster:B5_2_MonsterRedDevil_Wave6', 악마값글(표.get('B5_2_MonsterRedDevil_Wave6')), '체력 108 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 5웨이브 슬라임 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B5_2_MonsterSlime_Wave5', 악마값글(표.get('B5_2_MonsterSlime_Wave5')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('열째 맵 6웨이브 슬라임 값은 체력 200 · 속도 5 · 공격 간격 2 다', 'monster:B5_2_MonsterSlime_Wave6', 악마값글(표.get('B5_2_MonsterSlime_Wave6')), '체력 200 · 속도 5 · 공격 간격 2')) && 같음;
      await verify('열째 맵 악마 19종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(튜토리얼악마, async () => {
    let 화면: 튜토리얼화면 | undefined;
    await test.step('튜토리얼을 새로 연다', async () => {
      화면 = await 새튜토리얼에들어가기(game);
      await verify('튜토리얼이 열려 있다', await 지금장면(game), 'Tutorial', { blocker: true });
    });
    const 표 = new Map<string, 악마값>();
    await test.step('튜토리얼 「공격」 과제까지 가며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      for (const [이름, 값] of await 풀악마읽기(game, ['Tutorial_MonsterGhostBig_boss', 'Tutorial_MonsterRedDevil'])) 표.set(이름, 값);
      await 단계카드까지(game, 'AttackDevil');
      if (화면 !== undefined) await 카드넘기고과제시작까지(화면).catch(() => '');
      const 서있는 = await 켜진악마값읽기(game, 'Stationary');
      if (서있는 !== undefined) 표.set('Tutorial_MonsterGhost_Stationary', 서있는);
    });
    await test.step('튜토리얼 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('튜토리얼 보스 큰 유령 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:Tutorial_MonsterGhostBig_boss', 악마값글(표.get('Tutorial_MonsterGhostBig_boss')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('튜토리얼 서 있는 악마 값은 체력 60 · 속도 0 · 공격 간격 2 다', 'monster:Tutorial_MonsterGhost_Stationary', 악마값글(표.get('Tutorial_MonsterGhost_Stationary')), '체력 60 · 속도 0 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('튜토리얼 붉은 악마 값은 체력 20 · 속도 6 · 공격 간격 2 다', 'monster:Tutorial_MonsterRedDevil', 악마값글(표.get('Tutorial_MonsterRedDevil')), '체력 20 · 속도 6 · 공격 간격 2')) && 같음;
      await verify('튜토리얼 악마 3종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });
});
