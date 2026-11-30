import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { type 악마값, 악마값글, 웨이브넘기며악마읽기 } from './helpers/pool-read.helper.js';

const 일곱째맵 = defineCase({
  tcId: 'CGP-FN-592',
  name: '일곱째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 일곱째 맵 악마 27종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['일곱째 맵 「들쑥날쑥 해변」 스테이지가 열려 있다'],
  elements: ['monster:B5_MiddleBoss', 'monster:B5_MonsterGhostBig_Wave4', 'monster:B5_MonsterGhostBig_Wave5', 'monster:B5_MonsterGhostBig_Wave6', 'monster:B5_MonsterGhost_Wave1', 'monster:B5_MonsterGhost_Wave2', 'monster:B5_MonsterGhost_Wave3', 'monster:B5_MonsterGhost_Wave4', 'monster:B5_MonsterGhost_Wave5', 'monster:B5_MonsterGhost_Wave6', 'monster:B5_MonsterMimic_Wave 5', 'monster:B5_MonsterMimic_Wave 6', 'monster:B5_MonsterRangeDevil_Wave1', 'monster:B5_MonsterRangeDevil_Wave2', 'monster:B5_MonsterRangeDevil_Wave3', 'monster:B5_MonsterRangeDevil_Wave4', 'monster:B5_MonsterRangeDevil_Wave5', 'monster:B5_MonsterRangeDevil_Wave6', 'monster:B5_MonsterRedDevil_Wave1', 'monster:B5_MonsterRedDevil_Wave2', 'monster:B5_MonsterRedDevil_Wave3', 'monster:B5_MonsterRedDevil_Wave4', 'monster:B5_MonsterRedDevil_Wave5', 'monster:B5_MonsterRedDevil_Wave6', 'monster:B5_MonsterSlime_Wave2', 'monster:B5_MonsterSlime_Wave3', 'monster:B5_MonsterSlime_Wave4'],
  params: null,
  expected: null,
});

const 여덟째맵 = defineCase({
  tcId: 'CGP-FN-595',
  name: '여덟째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 여덟째 맵 악마 27종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['여덟째 맵 「고양이 마을 2」 스테이지가 열려 있다'],
  elements: ['monster:B1_2_MiddleBoss', 'monster:B1_2_MonsterGhostBig_Wave4', 'monster:B1_2_MonsterGhostBig_Wave6', 'monster:B1_2_MonsterGhost_Wave1', 'monster:B1_2_MonsterGhost_Wave2', 'monster:B1_2_MonsterGhost_Wave3', 'monster:B1_2_MonsterGhost_Wave4', 'monster:B1_2_MonsterGhost_Wave5', 'monster:B1_2_MonsterGhost_Wave6', 'monster:B1_2_MonsterMimic_Wave 5', 'monster:B1_2_MonsterMimic_Wave 6', 'monster:B1_2_MonsterRangeDevil_Wave1', 'monster:B1_2_MonsterRangeDevil_Wave2', 'monster:B1_2_MonsterRangeDevil_Wave3', 'monster:B1_2_MonsterRangeDevil_Wave4', 'monster:B1_2_MonsterRangeDevil_Wave5', 'monster:B1_2_MonsterRangeDevil_Wave6', 'monster:B1_2_MonsterRedDevil_Wave1', 'monster:B1_2_MonsterRedDevil_Wave2', 'monster:B1_2_MonsterRedDevil_Wave3', 'monster:B1_2_MonsterRedDevil_Wave4', 'monster:B1_2_MonsterRedDevil_Wave5', 'monster:B1_2_MonsterRedDevil_Wave6', 'monster:B1_2_MonsterSlime_Wave2', 'monster:B1_2_MonsterSlime_Wave3', 'monster:B1_2_MonsterSlime_Wave4', 'monster:B1_2_MonsterSlime_Wave5'],
  params: null,
  expected: null,
});

const 아홉째맵 = defineCase({
  tcId: 'CGP-FN-598',
  name: '아홉째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 아홉째 맵 악마 26종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['아홉째 맵 「고요한 유적지 2」 스테이지가 열려 있다'],
  elements: ['monster:B4_2_MiddleBoss', 'monster:B4_2_MiddleBoss_6', 'monster:B4_2_MonsterGhostBig_Wave4', 'monster:B4_2_MonsterGhostBig_Wave5', 'monster:B4_2_MonsterGhostBig_Wave7', 'monster:B4_2_MonsterGhost_Wave2', 'monster:B4_2_MonsterGhost_Wave3', 'monster:B4_2_MonsterGhost_Wave4', 'monster:B4_2_MonsterGhost_Wave5', 'monster:B4_2_MonsterGhost_Wave7', 'monster:B4_2_MonsterMimic_Wave 3', 'monster:B4_2_MonsterMimic_Wave 4', 'monster:B4_2_MonsterMimic_Wave 5', 'monster:B4_2_MonsterMimic_Wave 7', 'monster:B4_2_MonsterRangeDevil_Wave2', 'monster:B4_2_MonsterRangeDevil_Wave3', 'monster:B4_2_MonsterRangeDevil_Wave4', 'monster:B4_2_MonsterRangeDevil_Wave5', 'monster:B4_2_MonsterRangeDevil_Wave7', 'monster:B4_2_MonsterRedDevil_Wave2', 'monster:B4_2_MonsterRedDevil_Wave3', 'monster:B4_2_MonsterRedDevil_Wave4', 'monster:B4_2_MonsterRedDevil_Wave5', 'monster:B4_2_MonsterRedDevil_Wave7', 'monster:B4_2_MonsterSlime_Wave2', 'monster:B4_2_MonsterSlime_Wave3'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-043',
  name: '맵 악마 표 3 — 일곱째 · 여덟째 · 아홉째 맵',
  platforms: ['windows'],
  precondition: [],
  cases: [일곱째맵, 여덟째맵, 아홉째맵],
});

test(procedure, async ({ game }) => {
  await test.case(일곱째맵, async () => {
    await test.step('일곱째 맵 「들쑥날쑥 해변」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '들쑥날쑥 해변' });
      await verify('일곱째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom5', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('일곱째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom5', ['B5_MiddleBoss', 'B5_MonsterGhostBig_Wave4', 'B5_MonsterGhostBig_Wave5', 'B5_MonsterGhostBig_Wave6', 'B5_MonsterGhost_Wave1', 'B5_MonsterGhost_Wave2', 'B5_MonsterGhost_Wave3', 'B5_MonsterGhost_Wave4', 'B5_MonsterGhost_Wave5', 'B5_MonsterGhost_Wave6', 'B5_MonsterMimic_Wave 5', 'B5_MonsterMimic_Wave 6', 'B5_MonsterRangeDevil_Wave1', 'B5_MonsterRangeDevil_Wave2', 'B5_MonsterRangeDevil_Wave3', 'B5_MonsterRangeDevil_Wave4', 'B5_MonsterRangeDevil_Wave5', 'B5_MonsterRangeDevil_Wave6', 'B5_MonsterRedDevil_Wave1', 'B5_MonsterRedDevil_Wave2', 'B5_MonsterRedDevil_Wave3', 'B5_MonsterRedDevil_Wave4', 'B5_MonsterRedDevil_Wave5', 'B5_MonsterRedDevil_Wave6', 'B5_MonsterSlime_Wave2', 'B5_MonsterSlime_Wave3', 'B5_MonsterSlime_Wave4']);
    });
    await test.step('일곱째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('일곱째 맵 중간 보스 값은 체력 635 · 속도 5 · 공격 간격 1 다', 'monster:B5_MiddleBoss', 악마값글(표.get('B5_MiddleBoss')), '체력 635 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('일곱째 맵 4웨이브 큰 유령 값은 체력 350 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterGhostBig_Wave4', 악마값글(표.get('B5_MonsterGhostBig_Wave4')), '체력 350 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 5웨이브 큰 유령 값은 체력 490 · 속도 6 · 공격 간격 2 다', 'monster:B5_MonsterGhostBig_Wave5', 악마값글(표.get('B5_MonsterGhostBig_Wave5')), '체력 490 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 6웨이브 큰 유령 값은 체력 686 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterGhostBig_Wave6', 악마값글(표.get('B5_MonsterGhostBig_Wave6')), '체력 686 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 1웨이브 유령 값은 체력 65 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterGhost_Wave1', 악마값글(표.get('B5_MonsterGhost_Wave1')), '체력 65 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 2웨이브 유령 값은 체력 91 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterGhost_Wave2', 악마값글(표.get('B5_MonsterGhost_Wave2')), '체력 91 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 3웨이브 유령 값은 체력 127 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterGhost_Wave3', 악마값글(표.get('B5_MonsterGhost_Wave3')), '체력 127 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 4웨이브 유령 값은 체력 178 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterGhost_Wave4', 악마값글(표.get('B5_MonsterGhost_Wave4')), '체력 178 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 5웨이브 유령 값은 체력 249 · 속도 6 · 공격 간격 2 다', 'monster:B5_MonsterGhost_Wave5', 악마값글(표.get('B5_MonsterGhost_Wave5')), '체력 249 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 6웨이브 유령 값은 체력 349 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterGhost_Wave6', 악마값글(표.get('B5_MonsterGhost_Wave6')), '체력 349 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 5웨이브 미믹 값은 체력 290 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterMimic_Wave 5', 악마값글(표.get('B5_MonsterMimic_Wave 5')), '체력 290 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 6웨이브 미믹 값은 체력 390 · 속도 6 · 공격 간격 2 다', 'monster:B5_MonsterMimic_Wave 6', 악마값글(표.get('B5_MonsterMimic_Wave 6')), '체력 390 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 1웨이브 원거리 악마 값은 체력 80 · 속도 4 · 공격 간격 2 다', 'monster:B5_MonsterRangeDevil_Wave1', 악마값글(표.get('B5_MonsterRangeDevil_Wave1')), '체력 80 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 2웨이브 원거리 악마 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B5_MonsterRangeDevil_Wave2', 악마값글(표.get('B5_MonsterRangeDevil_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 3웨이브 원거리 악마 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B5_MonsterRangeDevil_Wave3', 악마값글(표.get('B5_MonsterRangeDevil_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 4웨이브 원거리 악마 값은 체력 196 · 속도 4 · 공격 간격 2 다', 'monster:B5_MonsterRangeDevil_Wave4', 악마값글(표.get('B5_MonsterRangeDevil_Wave4')), '체력 196 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 5웨이브 원거리 악마 값은 체력 274 · 속도 5 · 공격 간격 2 다', 'monster:B5_MonsterRangeDevil_Wave5', 악마값글(표.get('B5_MonsterRangeDevil_Wave5')), '체력 274 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 6웨이브 원거리 악마 값은 체력 384 · 속도 6 · 공격 간격 2 다', 'monster:B5_MonsterRangeDevil_Wave6', 악마값글(표.get('B5_MonsterRangeDevil_Wave6')), '체력 384 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 1웨이브 붉은 악마 값은 체력 40 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterRedDevil_Wave1', 악마값글(표.get('B5_MonsterRedDevil_Wave1')), '체력 40 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 2웨이브 붉은 악마 값은 체력 56 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterRedDevil_Wave2', 악마값글(표.get('B5_MonsterRedDevil_Wave2')), '체력 56 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 3웨이브 붉은 악마 값은 체력 78 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterRedDevil_Wave3', 악마값글(표.get('B5_MonsterRedDevil_Wave3')), '체력 78 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 4웨이브 붉은 악마 값은 체력 109 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterRedDevil_Wave4', 악마값글(표.get('B5_MonsterRedDevil_Wave4')), '체력 109 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 5웨이브 붉은 악마 값은 체력 153 · 속도 8 · 공격 간격 2 다', 'monster:B5_MonsterRedDevil_Wave5', 악마값글(표.get('B5_MonsterRedDevil_Wave5')), '체력 153 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 6웨이브 붉은 악마 값은 체력 214 · 속도 8 · 공격 간격 2 다', 'monster:B5_MonsterRedDevil_Wave6', 악마값글(표.get('B5_MonsterRedDevil_Wave6')), '체력 214 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 2웨이브 슬라임 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B5_MonsterSlime_Wave2', 악마값글(표.get('B5_MonsterSlime_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 3웨이브 슬라임 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B5_MonsterSlime_Wave3', 악마값글(표.get('B5_MonsterSlime_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('일곱째 맵 4웨이브 슬라임 값은 체력 109 · 속도 7 · 공격 간격 2 다', 'monster:B5_MonsterSlime_Wave4', 악마값글(표.get('B5_MonsterSlime_Wave4')), '체력 109 · 속도 7 · 공격 간격 2')) && 같음;
      await verify('일곱째 맵 악마 27종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(여덟째맵, async () => {
    await test.step('여덟째 맵 「고양이 마을 2」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '고양이 마을 2' });
      await verify('여덟째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom1_2', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('여덟째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom1_2', ['B1_2_MiddleBoss', 'B1_2_MonsterGhostBig_Wave4', 'B1_2_MonsterGhostBig_Wave6', 'B1_2_MonsterGhost_Wave1', 'B1_2_MonsterGhost_Wave2', 'B1_2_MonsterGhost_Wave3', 'B1_2_MonsterGhost_Wave4', 'B1_2_MonsterGhost_Wave5', 'B1_2_MonsterGhost_Wave6', 'B1_2_MonsterMimic_Wave 5', 'B1_2_MonsterMimic_Wave 6', 'B1_2_MonsterRangeDevil_Wave1', 'B1_2_MonsterRangeDevil_Wave2', 'B1_2_MonsterRangeDevil_Wave3', 'B1_2_MonsterRangeDevil_Wave4', 'B1_2_MonsterRangeDevil_Wave5', 'B1_2_MonsterRangeDevil_Wave6', 'B1_2_MonsterRedDevil_Wave1', 'B1_2_MonsterRedDevil_Wave2', 'B1_2_MonsterRedDevil_Wave3', 'B1_2_MonsterRedDevil_Wave4', 'B1_2_MonsterRedDevil_Wave5', 'B1_2_MonsterRedDevil_Wave6', 'B1_2_MonsterSlime_Wave2', 'B1_2_MonsterSlime_Wave3', 'B1_2_MonsterSlime_Wave4', 'B1_2_MonsterSlime_Wave5']);
    });
    await test.step('여덟째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('여덟째 맵 중간 보스 값은 체력 635 · 속도 5 · 공격 간격 1 다', 'monster:B1_2_MiddleBoss', 악마값글(표.get('B1_2_MiddleBoss')), '체력 635 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('여덟째 맵 4웨이브 큰 유령 값은 체력 350 · 속도 5 · 공격 간격 2 다', 'monster:B1_2_MonsterGhostBig_Wave4', 악마값글(표.get('B1_2_MonsterGhostBig_Wave4')), '체력 350 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 6웨이브 큰 유령 값은 체력 686 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterGhostBig_Wave6', 악마값글(표.get('B1_2_MonsterGhostBig_Wave6')), '체력 686 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 1웨이브 유령 값은 체력 65 · 속도 5 · 공격 간격 2 다', 'monster:B1_2_MonsterGhost_Wave1', 악마값글(표.get('B1_2_MonsterGhost_Wave1')), '체력 65 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 2웨이브 유령 값은 체력 91 · 속도 5 · 공격 간격 2 다', 'monster:B1_2_MonsterGhost_Wave2', 악마값글(표.get('B1_2_MonsterGhost_Wave2')), '체력 91 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 3웨이브 유령 값은 체력 127 · 속도 5 · 공격 간격 2 다', 'monster:B1_2_MonsterGhost_Wave3', 악마값글(표.get('B1_2_MonsterGhost_Wave3')), '체력 127 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 4웨이브 유령 값은 체력 178 · 속도 6 · 공격 간격 2 다', 'monster:B1_2_MonsterGhost_Wave4', 악마값글(표.get('B1_2_MonsterGhost_Wave4')), '체력 178 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 5웨이브 유령 값은 체력 249 · 속도 6 · 공격 간격 2 다', 'monster:B1_2_MonsterGhost_Wave5', 악마값글(표.get('B1_2_MonsterGhost_Wave5')), '체력 249 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 6웨이브 유령 값은 체력 349 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterGhost_Wave6', 악마값글(표.get('B1_2_MonsterGhost_Wave6')), '체력 349 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 5웨이브 미믹 값은 체력 260 · 속도 6 · 공격 간격 2 다', 'monster:B1_2_MonsterMimic_Wave 5', 악마값글(표.get('B1_2_MonsterMimic_Wave 5')), '체력 260 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 6웨이브 미믹 값은 체력 350 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterMimic_Wave 6', 악마값글(표.get('B1_2_MonsterMimic_Wave 6')), '체력 350 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 1웨이브 원거리 악마 값은 체력 80 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterRangeDevil_Wave1', 악마값글(표.get('B1_2_MonsterRangeDevil_Wave1')), '체력 80 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 2웨이브 원거리 악마 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterRangeDevil_Wave2', 악마값글(표.get('B1_2_MonsterRangeDevil_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 3웨이브 원거리 악마 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterRangeDevil_Wave3', 악마값글(표.get('B1_2_MonsterRangeDevil_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 4웨이브 원거리 악마 값은 체력 196 · 속도 5 · 공격 간격 2 다', 'monster:B1_2_MonsterRangeDevil_Wave4', 악마값글(표.get('B1_2_MonsterRangeDevil_Wave4')), '체력 196 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 5웨이브 원거리 악마 값은 체력 274 · 속도 5 · 공격 간격 2 다', 'monster:B1_2_MonsterRangeDevil_Wave5', 악마값글(표.get('B1_2_MonsterRangeDevil_Wave5')), '체력 274 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 6웨이브 원거리 악마 값은 체력 384 · 속도 6 · 공격 간격 2 다', 'monster:B1_2_MonsterRangeDevil_Wave6', 악마값글(표.get('B1_2_MonsterRangeDevil_Wave6')), '체력 384 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 1웨이브 붉은 악마 값은 체력 40 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterRedDevil_Wave1', 악마값글(표.get('B1_2_MonsterRedDevil_Wave1')), '체력 40 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 2웨이브 붉은 악마 값은 체력 56 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterRedDevil_Wave2', 악마값글(표.get('B1_2_MonsterRedDevil_Wave2')), '체력 56 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 3웨이브 붉은 악마 값은 체력 78 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterRedDevil_Wave3', 악마값글(표.get('B1_2_MonsterRedDevil_Wave3')), '체력 78 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 4웨이브 붉은 악마 값은 체력 109 · 속도 7 · 공격 간격 2 다', 'monster:B1_2_MonsterRedDevil_Wave4', 악마값글(표.get('B1_2_MonsterRedDevil_Wave4')), '체력 109 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 5웨이브 붉은 악마 값은 체력 153 · 속도 8 · 공격 간격 2 다', 'monster:B1_2_MonsterRedDevil_Wave5', 악마값글(표.get('B1_2_MonsterRedDevil_Wave5')), '체력 153 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 6웨이브 붉은 악마 값은 체력 214 · 속도 8 · 공격 간격 2 다', 'monster:B1_2_MonsterRedDevil_Wave6', 악마값글(표.get('B1_2_MonsterRedDevil_Wave6')), '체력 214 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 2웨이브 슬라임 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterSlime_Wave2', 악마값글(표.get('B1_2_MonsterSlime_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 3웨이브 슬라임 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterSlime_Wave3', 악마값글(표.get('B1_2_MonsterSlime_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 4웨이브 슬라임 값은 체력 196 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterSlime_Wave4', 악마값글(표.get('B1_2_MonsterSlime_Wave4')), '체력 196 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여덟째 맵 5웨이브 슬라임 값은 체력 274 · 속도 4 · 공격 간격 2 다', 'monster:B1_2_MonsterSlime_Wave5', 악마값글(표.get('B1_2_MonsterSlime_Wave5')), '체력 274 · 속도 4 · 공격 간격 2')) && 같음;
      await verify('여덟째 맵 악마 27종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(아홉째맵, async () => {
    await test.step('아홉째 맵 「고요한 유적지 2」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '고요한 유적지 2' });
      await verify('아홉째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom4_2', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('아홉째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom4_2', ['B4_2_MiddleBoss', 'B4_2_MiddleBoss_6', 'B4_2_MonsterGhostBig_Wave4', 'B4_2_MonsterGhostBig_Wave5', 'B4_2_MonsterGhostBig_Wave7', 'B4_2_MonsterGhost_Wave2', 'B4_2_MonsterGhost_Wave3', 'B4_2_MonsterGhost_Wave4', 'B4_2_MonsterGhost_Wave5', 'B4_2_MonsterGhost_Wave7', 'B4_2_MonsterMimic_Wave 3', 'B4_2_MonsterMimic_Wave 4', 'B4_2_MonsterMimic_Wave 5', 'B4_2_MonsterMimic_Wave 7', 'B4_2_MonsterRangeDevil_Wave2', 'B4_2_MonsterRangeDevil_Wave3', 'B4_2_MonsterRangeDevil_Wave4', 'B4_2_MonsterRangeDevil_Wave5', 'B4_2_MonsterRangeDevil_Wave7', 'B4_2_MonsterRedDevil_Wave2', 'B4_2_MonsterRedDevil_Wave3', 'B4_2_MonsterRedDevil_Wave4', 'B4_2_MonsterRedDevil_Wave5', 'B4_2_MonsterRedDevil_Wave7', 'B4_2_MonsterSlime_Wave2', 'B4_2_MonsterSlime_Wave3']);
    });
    await test.step('아홉째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('아홉째 맵 중간 보스 B4_2_MiddleBoss 값은 체력 350 · 속도 5 · 공격 간격 1 다', 'monster:B4_2_MiddleBoss', 악마값글(표.get('B4_2_MiddleBoss')), '체력 350 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('아홉째 맵 중간 보스 B4_2_MiddleBoss_6 값은 체력 1000 · 속도 4 · 공격 간격 1 다', 'monster:B4_2_MiddleBoss_6', 악마값글(표.get('B4_2_MiddleBoss_6')), '체력 1000 · 속도 4 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('아홉째 맵 4웨이브 큰 유령 값은 체력 300 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhostBig_Wave4', 악마값글(표.get('B4_2_MonsterGhostBig_Wave4')), '체력 300 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 5웨이브 큰 유령 값은 체력 400 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhostBig_Wave5', 악마값글(표.get('B4_2_MonsterGhostBig_Wave5')), '체력 400 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 7웨이브 큰 유령 값은 체력 450 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhostBig_Wave7', 악마값글(표.get('B4_2_MonsterGhostBig_Wave7')), '체력 450 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 2웨이브 유령 값은 체력 91 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterGhost_Wave2', 악마값글(표.get('B4_2_MonsterGhost_Wave2')), '체력 91 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 3웨이브 유령 값은 체력 127 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhost_Wave3', 악마값글(표.get('B4_2_MonsterGhost_Wave3')), '체력 127 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 4웨이브 유령 값은 체력 178 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhost_Wave4', 악마값글(표.get('B4_2_MonsterGhost_Wave4')), '체력 178 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 5웨이브 유령 값은 체력 249 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhost_Wave5', 악마값글(표.get('B4_2_MonsterGhost_Wave5')), '체력 249 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 7웨이브 유령 값은 체력 349 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterGhost_Wave7', 악마값글(표.get('B4_2_MonsterGhost_Wave7')), '체력 349 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 3웨이브 미믹 값은 체력 150 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterMimic_Wave 3', 악마값글(표.get('B4_2_MonsterMimic_Wave 3')), '체력 150 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 4웨이브 미믹 값은 체력 220 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterMimic_Wave 4', 악마값글(표.get('B4_2_MonsterMimic_Wave 4')), '체력 220 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 5웨이브 미믹 값은 체력 290 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterMimic_Wave 5', 악마값글(표.get('B4_2_MonsterMimic_Wave 5')), '체력 290 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 7웨이브 미믹 값은 체력 390 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterMimic_Wave 7', 악마값글(표.get('B4_2_MonsterMimic_Wave 7')), '체력 390 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 2웨이브 원거리 악마 값은 체력 100 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterRangeDevil_Wave2', 악마값글(표.get('B4_2_MonsterRangeDevil_Wave2')), '체력 100 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 3웨이브 원거리 악마 값은 체력 140 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterRangeDevil_Wave3', 악마값글(표.get('B4_2_MonsterRangeDevil_Wave3')), '체력 140 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 4웨이브 원거리 악마 값은 체력 196 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterRangeDevil_Wave4', 악마값글(표.get('B4_2_MonsterRangeDevil_Wave4')), '체력 196 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 5웨이브 원거리 악마 값은 체력 274 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterRangeDevil_Wave5', 악마값글(표.get('B4_2_MonsterRangeDevil_Wave5')), '체력 274 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 7웨이브 원거리 악마 값은 체력 384 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterRangeDevil_Wave7', 악마값글(표.get('B4_2_MonsterRangeDevil_Wave7')), '체력 384 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 2웨이브 붉은 악마 값은 체력 56 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterRedDevil_Wave2', 악마값글(표.get('B4_2_MonsterRedDevil_Wave2')), '체력 56 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 3웨이브 붉은 악마 값은 체력 78 · 속도 5 · 공격 간격 2 다', 'monster:B4_2_MonsterRedDevil_Wave3', 악마값글(표.get('B4_2_MonsterRedDevil_Wave3')), '체력 78 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 4웨이브 붉은 악마 값은 체력 109 · 속도 6 · 공격 간격 2 다', 'monster:B4_2_MonsterRedDevil_Wave4', 악마값글(표.get('B4_2_MonsterRedDevil_Wave4')), '체력 109 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 5웨이브 붉은 악마 값은 체력 153 · 속도 6 · 공격 간격 2 다', 'monster:B4_2_MonsterRedDevil_Wave5', 악마값글(표.get('B4_2_MonsterRedDevil_Wave5')), '체력 153 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 7웨이브 붉은 악마 값은 체력 200 · 속도 6 · 공격 간격 2 다', 'monster:B4_2_MonsterRedDevil_Wave7', 악마값글(표.get('B4_2_MonsterRedDevil_Wave7')), '체력 200 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 2웨이브 슬라임 값은 체력 100 · 속도 3 · 공격 간격 2 다', 'monster:B4_2_MonsterSlime_Wave2', 악마값글(표.get('B4_2_MonsterSlime_Wave2')), '체력 100 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('아홉째 맵 3웨이브 슬라임 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B4_2_MonsterSlime_Wave3', 악마값글(표.get('B4_2_MonsterSlime_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      await verify('아홉째 맵 악마 26종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });
});
