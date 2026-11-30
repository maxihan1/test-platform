import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { type 악마값, 악마값글, 웨이브넘기며악마읽기 } from './helpers/pool-read.helper.js';

const 넷째맵 = defineCase({
  tcId: 'CGP-FN-583',
  name: '넷째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 넷째 맵 악마 27종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['넷째 맵 「회오리 절벽」 스테이지가 열려 있다'],
  elements: ['monster:B2_2_MiddleBoss', 'monster:B2_2_MonsterGhostBig_Wave4', 'monster:B2_2_MonsterGhostBig_Wave5', 'monster:B2_2_MonsterGhostBig_Wave6', 'monster:B2_2_MonsterGhost_Wave1', 'monster:B2_2_MonsterGhost_Wave2', 'monster:B2_2_MonsterGhost_Wave3', 'monster:B2_2_MonsterGhost_Wave4', 'monster:B2_2_MonsterGhost_Wave5', 'monster:B2_2_MonsterGhost_Wave6', 'monster:B2_2_MonsterMimic_Wave 5', 'monster:B2_2_MonsterMimic_Wave 6', 'monster:B2_2_MonsterRangeDevil_Wave1', 'monster:B2_2_MonsterRangeDevil_Wave2', 'monster:B2_2_MonsterRangeDevil_Wave3', 'monster:B2_2_MonsterRangeDevil_Wave4', 'monster:B2_2_MonsterRangeDevil_Wave5', 'monster:B2_2_MonsterRangeDevil_Wave6', 'monster:B2_2_MonsterRedDevil_Wave1', 'monster:B2_2_MonsterRedDevil_Wave2', 'monster:B2_2_MonsterRedDevil_Wave3', 'monster:B2_2_MonsterRedDevil_Wave4', 'monster:B2_2_MonsterRedDevil_Wave5', 'monster:B2_2_MonsterRedDevil_Wave6', 'monster:B2_2_MonsterSlime_Wave2', 'monster:B2_2_MonsterSlime_Wave3', 'monster:B2_2_MonsterSlime_Wave4'],
  params: null,
  expected: null,
});

const 다섯째맵 = defineCase({
  tcId: 'CGP-FN-586',
  name: '다섯째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 다섯째 맵 악마 26종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['다섯째 맵 「고양이 마을」 스테이지가 열려 있다'],
  elements: ['monster:B1_MiddleBoss', 'monster:B1_MonsterBeholder_Wave 5', 'monster:B1_MonsterBeholder_Wave 6', 'monster:B1_MonsterGhostBig_Wave4', 'monster:B1_MonsterGhostBig_Wave5', 'monster:B1_MonsterGhostBig_Wave6', 'monster:B1_MonsterGhost_Wave1', 'monster:B1_MonsterGhost_Wave2', 'monster:B1_MonsterGhost_Wave3', 'monster:B1_MonsterGhost_Wave4', 'monster:B1_MonsterGhost_Wave5', 'monster:B1_MonsterGhost_Wave6', 'monster:B1_MonsterMimic_Wave 5', 'monster:B1_MonsterMimic_Wave 6', 'monster:B1_MonsterRangeDevil_Wave1', 'monster:B1_MonsterRangeDevil_Wave2', 'monster:B1_MonsterRangeDevil_Wave3', 'monster:B1_MonsterRangeDevil_Wave4', 'monster:B1_MonsterRangeDevil_Wave5', 'monster:B1_MonsterRangeDevil_Wave6', 'monster:B1_MonsterRedDevil_Wave1', 'monster:B1_MonsterRedDevil_Wave2', 'monster:B1_MonsterRedDevil_Wave3', 'monster:B1_MonsterRedDevil_Wave4', 'monster:B1_MonsterRedDevil_Wave5', 'monster:B1_MonsterRedDevil_Wave6'],
  params: null,
  expected: null,
});

const 여섯째맵 = defineCase({
  tcId: 'CGP-FN-589',
  name: '여섯째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 여섯째 맵 악마 25종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['여섯째 맵 「고요한 유적지」 스테이지가 열려 있다'],
  elements: ['monster:B4_MiddleBoss', 'monster:B4_MiddleBoss_6', 'monster:B4_MonsterBeholder_Wave 3', 'monster:B4_MonsterBeholder_Wave 4', 'monster:B4_MonsterBeholder_Wave 5', 'monster:B4_MonsterBeholder_Wave 7', 'monster:B4_MonsterGhostBig_Wave4', 'monster:B4_MonsterGhostBig_Wave5', 'monster:B4_MonsterGhostBig_Wave7', 'monster:B4_MonsterGhost_Wave1', 'monster:B4_MonsterGhost_Wave2', 'monster:B4_MonsterGhost_Wave3', 'monster:B4_MonsterGhost_Wave4', 'monster:B4_MonsterGhost_Wave5', 'monster:B4_MonsterGhost_Wave7', 'monster:B4_MonsterMimic_Wave 3', 'monster:B4_MonsterMimic_Wave 4', 'monster:B4_MonsterMimic_Wave 5', 'monster:B4_MonsterMimic_Wave 7', 'monster:B4_MonsterRangeDevil_Wave1', 'monster:B4_MonsterRangeDevil_Wave2', 'monster:B4_MonsterRangeDevil_Wave3', 'monster:B4_MonsterRangeDevil_Wave4', 'monster:B4_MonsterRangeDevil_Wave5', 'monster:B4_MonsterRangeDevil_Wave7'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-042',
  name: '맵 악마 표 2 — 넷째 · 다섯째 · 여섯째 맵',
  platforms: ['windows'],
  precondition: [],
  cases: [넷째맵, 다섯째맵, 여섯째맵],
});

test(procedure, async ({ game }) => {
  await test.case(넷째맵, async () => {
    await test.step('넷째 맵 「회오리 절벽」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '회오리 절벽' });
      await verify('넷째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom2_2', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('넷째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom2_2', ['B2_2_MiddleBoss', 'B2_2_MonsterGhostBig_Wave4', 'B2_2_MonsterGhostBig_Wave5', 'B2_2_MonsterGhostBig_Wave6', 'B2_2_MonsterGhost_Wave1', 'B2_2_MonsterGhost_Wave2', 'B2_2_MonsterGhost_Wave3', 'B2_2_MonsterGhost_Wave4', 'B2_2_MonsterGhost_Wave5', 'B2_2_MonsterGhost_Wave6', 'B2_2_MonsterMimic_Wave 5', 'B2_2_MonsterMimic_Wave 6', 'B2_2_MonsterRangeDevil_Wave1', 'B2_2_MonsterRangeDevil_Wave2', 'B2_2_MonsterRangeDevil_Wave3', 'B2_2_MonsterRangeDevil_Wave4', 'B2_2_MonsterRangeDevil_Wave5', 'B2_2_MonsterRangeDevil_Wave6', 'B2_2_MonsterRedDevil_Wave1', 'B2_2_MonsterRedDevil_Wave2', 'B2_2_MonsterRedDevil_Wave3', 'B2_2_MonsterRedDevil_Wave4', 'B2_2_MonsterRedDevil_Wave5', 'B2_2_MonsterRedDevil_Wave6', 'B2_2_MonsterSlime_Wave2', 'B2_2_MonsterSlime_Wave3', 'B2_2_MonsterSlime_Wave4']);
    });
    await test.step('넷째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('넷째 맵 중간 보스 값은 체력 635 · 속도 5 · 공격 간격 1 다', 'monster:B2_2_MiddleBoss', 악마값글(표.get('B2_2_MiddleBoss')), '체력 635 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('넷째 맵 4웨이브 큰 유령 값은 체력 350 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterGhostBig_Wave4', 악마값글(표.get('B2_2_MonsterGhostBig_Wave4')), '체력 350 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 5웨이브 큰 유령 값은 체력 490 · 속도 6 · 공격 간격 2 다', 'monster:B2_2_MonsterGhostBig_Wave5', 악마값글(표.get('B2_2_MonsterGhostBig_Wave5')), '체력 490 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 6웨이브 큰 유령 값은 체력 686 · 속도 7 · 공격 간격 2 다', 'monster:B2_2_MonsterGhostBig_Wave6', 악마값글(표.get('B2_2_MonsterGhostBig_Wave6')), '체력 686 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 1웨이브 유령 값은 체력 65 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterGhost_Wave1', 악마값글(표.get('B2_2_MonsterGhost_Wave1')), '체력 65 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 2웨이브 유령 값은 체력 91 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterGhost_Wave2', 악마값글(표.get('B2_2_MonsterGhost_Wave2')), '체력 91 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 3웨이브 유령 값은 체력 127 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterGhost_Wave3', 악마값글(표.get('B2_2_MonsterGhost_Wave3')), '체력 127 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 4웨이브 유령 값은 체력 178 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterGhost_Wave4', 악마값글(표.get('B2_2_MonsterGhost_Wave4')), '체력 178 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 5웨이브 유령 값은 체력 249 · 속도 6 · 공격 간격 2 다', 'monster:B2_2_MonsterGhost_Wave5', 악마값글(표.get('B2_2_MonsterGhost_Wave5')), '체력 249 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 6웨이브 유령 값은 체력 349 · 속도 7 · 공격 간격 2 다', 'monster:B2_2_MonsterGhost_Wave6', 악마값글(표.get('B2_2_MonsterGhost_Wave6')), '체력 349 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 5웨이브 미믹 값은 체력 290 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterMimic_Wave 5', 악마값글(표.get('B2_2_MonsterMimic_Wave 5')), '체력 290 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 6웨이브 미믹 값은 체력 390 · 속도 6 · 공격 간격 2 다', 'monster:B2_2_MonsterMimic_Wave 6', 악마값글(표.get('B2_2_MonsterMimic_Wave 6')), '체력 390 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 1웨이브 원거리 악마 값은 체력 80 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterRangeDevil_Wave1', 악마값글(표.get('B2_2_MonsterRangeDevil_Wave1')), '체력 80 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 2웨이브 원거리 악마 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterRangeDevil_Wave2', 악마값글(표.get('B2_2_MonsterRangeDevil_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 3웨이브 원거리 악마 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterRangeDevil_Wave3', 악마값글(표.get('B2_2_MonsterRangeDevil_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 4웨이브 원거리 악마 값은 체력 196 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterRangeDevil_Wave4', 악마값글(표.get('B2_2_MonsterRangeDevil_Wave4')), '체력 196 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 5웨이브 원거리 악마 값은 체력 274 · 속도 5 · 공격 간격 2 다', 'monster:B2_2_MonsterRangeDevil_Wave5', 악마값글(표.get('B2_2_MonsterRangeDevil_Wave5')), '체력 274 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 6웨이브 원거리 악마 값은 체력 384 · 속도 6 · 공격 간격 2 다', 'monster:B2_2_MonsterRangeDevil_Wave6', 악마값글(표.get('B2_2_MonsterRangeDevil_Wave6')), '체력 384 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 1웨이브 붉은 악마 값은 체력 40 · 속도 7 · 공격 간격 2 다', 'monster:B2_2_MonsterRedDevil_Wave1', 악마값글(표.get('B2_2_MonsterRedDevil_Wave1')), '체력 40 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 2웨이브 붉은 악마 값은 체력 56 · 속도 7 · 공격 간격 2 다', 'monster:B2_2_MonsterRedDevil_Wave2', 악마값글(표.get('B2_2_MonsterRedDevil_Wave2')), '체력 56 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 3웨이브 붉은 악마 값은 체력 78 · 속도 7 · 공격 간격 2 다', 'monster:B2_2_MonsterRedDevil_Wave3', 악마값글(표.get('B2_2_MonsterRedDevil_Wave3')), '체력 78 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 4웨이브 붉은 악마 값은 체력 109 · 속도 7 · 공격 간격 2 다', 'monster:B2_2_MonsterRedDevil_Wave4', 악마값글(표.get('B2_2_MonsterRedDevil_Wave4')), '체력 109 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 5웨이브 붉은 악마 값은 체력 153 · 속도 8 · 공격 간격 2 다', 'monster:B2_2_MonsterRedDevil_Wave5', 악마값글(표.get('B2_2_MonsterRedDevil_Wave5')), '체력 153 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 6웨이브 붉은 악마 값은 체력 214 · 속도 8 · 공격 간격 2 다', 'monster:B2_2_MonsterRedDevil_Wave6', 악마값글(표.get('B2_2_MonsterRedDevil_Wave6')), '체력 214 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 2웨이브 슬라임 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterSlime_Wave2', 악마값글(표.get('B2_2_MonsterSlime_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 3웨이브 슬라임 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterSlime_Wave3', 악마값글(표.get('B2_2_MonsterSlime_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('넷째 맵 4웨이브 슬라임 값은 체력 196 · 속도 4 · 공격 간격 2 다', 'monster:B2_2_MonsterSlime_Wave4', 악마값글(표.get('B2_2_MonsterSlime_Wave4')), '체력 196 · 속도 4 · 공격 간격 2')) && 같음;
      await verify('넷째 맵 악마 27종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(다섯째맵, async () => {
    await test.step('다섯째 맵 「고양이 마을」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '고양이 마을' });
      await verify('다섯째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('다섯째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom', ['B1_MiddleBoss', 'B1_MonsterBeholder_Wave 5', 'B1_MonsterBeholder_Wave 6', 'B1_MonsterGhostBig_Wave4', 'B1_MonsterGhostBig_Wave5', 'B1_MonsterGhostBig_Wave6', 'B1_MonsterGhost_Wave1', 'B1_MonsterGhost_Wave2', 'B1_MonsterGhost_Wave3', 'B1_MonsterGhost_Wave4', 'B1_MonsterGhost_Wave5', 'B1_MonsterGhost_Wave6', 'B1_MonsterMimic_Wave 5', 'B1_MonsterMimic_Wave 6', 'B1_MonsterRangeDevil_Wave1', 'B1_MonsterRangeDevil_Wave2', 'B1_MonsterRangeDevil_Wave3', 'B1_MonsterRangeDevil_Wave4', 'B1_MonsterRangeDevil_Wave5', 'B1_MonsterRangeDevil_Wave6', 'B1_MonsterRedDevil_Wave1', 'B1_MonsterRedDevil_Wave2', 'B1_MonsterRedDevil_Wave3', 'B1_MonsterRedDevil_Wave4', 'B1_MonsterRedDevil_Wave5', 'B1_MonsterRedDevil_Wave6']);
    });
    await test.step('다섯째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('다섯째 맵 중간 보스 값은 체력 635 · 속도 5 · 공격 간격 1 다', 'monster:B1_MiddleBoss', 악마값글(표.get('B1_MiddleBoss')), '체력 635 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('다섯째 맵 5웨이브 눈알 악마 값은 체력 150 · 속도 8 · 공격 간격 2 다', 'monster:B1_MonsterBeholder_Wave 5', 악마값글(표.get('B1_MonsterBeholder_Wave 5')), '체력 150 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 6웨이브 눈알 악마 값은 체력 210 · 속도 8 · 공격 간격 2 다', 'monster:B1_MonsterBeholder_Wave 6', 악마값글(표.get('B1_MonsterBeholder_Wave 6')), '체력 210 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 4웨이브 큰 유령 값은 체력 178 · 속도 6 · 공격 간격 2 다', 'monster:B1_MonsterGhostBig_Wave4', 악마값글(표.get('B1_MonsterGhostBig_Wave4')), '체력 178 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 5웨이브 큰 유령 값은 체력 249 · 속도 6 · 공격 간격 2 다', 'monster:B1_MonsterGhostBig_Wave5', 악마값글(표.get('B1_MonsterGhostBig_Wave5')), '체력 249 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 6웨이브 큰 유령 값은 체력 349 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterGhostBig_Wave6', 악마값글(표.get('B1_MonsterGhostBig_Wave6')), '체력 349 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 1웨이브 유령 값은 체력 65 · 속도 5 · 공격 간격 2 다', 'monster:B1_MonsterGhost_Wave1', 악마값글(표.get('B1_MonsterGhost_Wave1')), '체력 65 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 2웨이브 유령 값은 체력 91 · 속도 5 · 공격 간격 2 다', 'monster:B1_MonsterGhost_Wave2', 악마값글(표.get('B1_MonsterGhost_Wave2')), '체력 91 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 3웨이브 유령 값은 체력 127 · 속도 5 · 공격 간격 2 다', 'monster:B1_MonsterGhost_Wave3', 악마값글(표.get('B1_MonsterGhost_Wave3')), '체력 127 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 4웨이브 유령 값은 체력 178 · 속도 6 · 공격 간격 2 다', 'monster:B1_MonsterGhost_Wave4', 악마값글(표.get('B1_MonsterGhost_Wave4')), '체력 178 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 5웨이브 유령 값은 체력 249 · 속도 6 · 공격 간격 2 다', 'monster:B1_MonsterGhost_Wave5', 악마값글(표.get('B1_MonsterGhost_Wave5')), '체력 249 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 6웨이브 유령 값은 체력 349 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterGhost_Wave6', 악마값글(표.get('B1_MonsterGhost_Wave6')), '체력 349 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 5웨이브 미믹 값은 체력 260 · 속도 6 · 공격 간격 2 다', 'monster:B1_MonsterMimic_Wave 5', 악마값글(표.get('B1_MonsterMimic_Wave 5')), '체력 260 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 6웨이브 미믹 값은 체력 350 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterMimic_Wave 6', 악마값글(표.get('B1_MonsterMimic_Wave 6')), '체력 350 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 1웨이브 원거리 악마 값은 체력 80 · 속도 4 · 공격 간격 2 다', 'monster:B1_MonsterRangeDevil_Wave1', 악마값글(표.get('B1_MonsterRangeDevil_Wave1')), '체력 80 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 2웨이브 원거리 악마 값은 체력 100 · 속도 4 · 공격 간격 2 다', 'monster:B1_MonsterRangeDevil_Wave2', 악마값글(표.get('B1_MonsterRangeDevil_Wave2')), '체력 100 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 3웨이브 원거리 악마 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B1_MonsterRangeDevil_Wave3', 악마값글(표.get('B1_MonsterRangeDevil_Wave3')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 4웨이브 원거리 악마 값은 체력 196 · 속도 5 · 공격 간격 2 다', 'monster:B1_MonsterRangeDevil_Wave4', 악마값글(표.get('B1_MonsterRangeDevil_Wave4')), '체력 196 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 5웨이브 원거리 악마 값은 체력 274 · 속도 5 · 공격 간격 2 다', 'monster:B1_MonsterRangeDevil_Wave5', 악마값글(표.get('B1_MonsterRangeDevil_Wave5')), '체력 274 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 6웨이브 원거리 악마 값은 체력 384 · 속도 6 · 공격 간격 2 다', 'monster:B1_MonsterRangeDevil_Wave6', 악마값글(표.get('B1_MonsterRangeDevil_Wave6')), '체력 384 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 1웨이브 붉은 악마 값은 체력 40 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterRedDevil_Wave1', 악마값글(표.get('B1_MonsterRedDevil_Wave1')), '체력 40 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 2웨이브 붉은 악마 값은 체력 56 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterRedDevil_Wave2', 악마값글(표.get('B1_MonsterRedDevil_Wave2')), '체력 56 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 3웨이브 붉은 악마 값은 체력 78 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterRedDevil_Wave3', 악마값글(표.get('B1_MonsterRedDevil_Wave3')), '체력 78 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 4웨이브 붉은 악마 값은 체력 109 · 속도 7 · 공격 간격 2 다', 'monster:B1_MonsterRedDevil_Wave4', 악마값글(표.get('B1_MonsterRedDevil_Wave4')), '체력 109 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 5웨이브 붉은 악마 값은 체력 153 · 속도 8 · 공격 간격 2 다', 'monster:B1_MonsterRedDevil_Wave5', 악마값글(표.get('B1_MonsterRedDevil_Wave5')), '체력 153 · 속도 8 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('다섯째 맵 6웨이브 붉은 악마 값은 체력 214 · 속도 8 · 공격 간격 2 다', 'monster:B1_MonsterRedDevil_Wave6', 악마값글(표.get('B1_MonsterRedDevil_Wave6')), '체력 214 · 속도 8 · 공격 간격 2')) && 같음;
      await verify('다섯째 맵 악마 26종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(여섯째맵, async () => {
    await test.step('여섯째 맵 「고요한 유적지」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '고요한 유적지' });
      await verify('여섯째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom4', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('여섯째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom4', ['B4_MiddleBoss', 'B4_MiddleBoss_6', 'B4_MonsterBeholder_Wave 3', 'B4_MonsterBeholder_Wave 4', 'B4_MonsterBeholder_Wave 5', 'B4_MonsterBeholder_Wave 7', 'B4_MonsterGhostBig_Wave4', 'B4_MonsterGhostBig_Wave5', 'B4_MonsterGhostBig_Wave7', 'B4_MonsterGhost_Wave1', 'B4_MonsterGhost_Wave2', 'B4_MonsterGhost_Wave3', 'B4_MonsterGhost_Wave4', 'B4_MonsterGhost_Wave5', 'B4_MonsterGhost_Wave7', 'B4_MonsterMimic_Wave 3', 'B4_MonsterMimic_Wave 4', 'B4_MonsterMimic_Wave 5', 'B4_MonsterMimic_Wave 7', 'B4_MonsterRangeDevil_Wave1', 'B4_MonsterRangeDevil_Wave2', 'B4_MonsterRangeDevil_Wave3', 'B4_MonsterRangeDevil_Wave4', 'B4_MonsterRangeDevil_Wave5', 'B4_MonsterRangeDevil_Wave7']);
    });
    await test.step('여섯째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('여섯째 맵 중간 보스 B4_MiddleBoss 값은 체력 350 · 속도 5 · 공격 간격 1 다', 'monster:B4_MiddleBoss', 악마값글(표.get('B4_MiddleBoss')), '체력 350 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('여섯째 맵 중간 보스 B4_MiddleBoss_6 값은 체력 1000 · 속도 4 · 공격 간격 1 다', 'monster:B4_MiddleBoss_6', 악마값글(표.get('B4_MiddleBoss_6')), '체력 1000 · 속도 4 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('여섯째 맵 3웨이브 눈알 악마 값은 체력 80 · 속도 5 · 공격 간격 2 다', 'monster:B4_MonsterBeholder_Wave 3', 악마값글(표.get('B4_MonsterBeholder_Wave 3')), '체력 80 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 4웨이브 눈알 악마 값은 체력 110 · 속도 6 · 공격 간격 2 다', 'monster:B4_MonsterBeholder_Wave 4', 악마값글(표.get('B4_MonsterBeholder_Wave 4')), '체력 110 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 5웨이브 눈알 악마 값은 체력 160 · 속도 6 · 공격 간격 2 다', 'monster:B4_MonsterBeholder_Wave 5', 악마값글(표.get('B4_MonsterBeholder_Wave 5')), '체력 160 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 7웨이브 눈알 악마 값은 체력 210 · 속도 6 · 공격 간격 2 다', 'monster:B4_MonsterBeholder_Wave 7', 악마값글(표.get('B4_MonsterBeholder_Wave 7')), '체력 210 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 4웨이브 큰 유령 값은 체력 300 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhostBig_Wave4', 악마값글(표.get('B4_MonsterGhostBig_Wave4')), '체력 300 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 5웨이브 큰 유령 값은 체력 400 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhostBig_Wave5', 악마값글(표.get('B4_MonsterGhostBig_Wave5')), '체력 400 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 7웨이브 큰 유령 값은 체력 450 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhostBig_Wave7', 악마값글(표.get('B4_MonsterGhostBig_Wave7')), '체력 450 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 1웨이브 유령 값은 체력 65 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterGhost_Wave1', 악마값글(표.get('B4_MonsterGhost_Wave1')), '체력 65 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 2웨이브 유령 값은 체력 91 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterGhost_Wave2', 악마값글(표.get('B4_MonsterGhost_Wave2')), '체력 91 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 3웨이브 유령 값은 체력 127 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhost_Wave3', 악마값글(표.get('B4_MonsterGhost_Wave3')), '체력 127 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 4웨이브 유령 값은 체력 178 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhost_Wave4', 악마값글(표.get('B4_MonsterGhost_Wave4')), '체력 178 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 5웨이브 유령 값은 체력 249 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhost_Wave5', 악마값글(표.get('B4_MonsterGhost_Wave5')), '체력 249 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 7웨이브 유령 값은 체력 349 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterGhost_Wave7', 악마값글(표.get('B4_MonsterGhost_Wave7')), '체력 349 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 3웨이브 미믹 값은 체력 150 · 속도 4 · 공격 간격 2 다', 'monster:B4_MonsterMimic_Wave 3', 악마값글(표.get('B4_MonsterMimic_Wave 3')), '체력 150 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 4웨이브 미믹 값은 체력 220 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterMimic_Wave 4', 악마값글(표.get('B4_MonsterMimic_Wave 4')), '체력 220 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 5웨이브 미믹 값은 체력 290 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterMimic_Wave 5', 악마값글(표.get('B4_MonsterMimic_Wave 5')), '체력 290 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 7웨이브 미믹 값은 체력 390 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterMimic_Wave 7', 악마값글(표.get('B4_MonsterMimic_Wave 7')), '체력 390 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 1웨이브 원거리 악마 값은 체력 80 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterRangeDevil_Wave1', 악마값글(표.get('B4_MonsterRangeDevil_Wave1')), '체력 80 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 2웨이브 원거리 악마 값은 체력 100 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterRangeDevil_Wave2', 악마값글(표.get('B4_MonsterRangeDevil_Wave2')), '체력 100 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 3웨이브 원거리 악마 값은 체력 140 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterRangeDevil_Wave3', 악마값글(표.get('B4_MonsterRangeDevil_Wave3')), '체력 140 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 4웨이브 원거리 악마 값은 체력 196 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterRangeDevil_Wave4', 악마값글(표.get('B4_MonsterRangeDevil_Wave4')), '체력 196 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 5웨이브 원거리 악마 값은 체력 274 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterRangeDevil_Wave5', 악마값글(표.get('B4_MonsterRangeDevil_Wave5')), '체력 274 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('여섯째 맵 7웨이브 원거리 악마 값은 체력 384 · 속도 3 · 공격 간격 2 다', 'monster:B4_MonsterRangeDevil_Wave7', 악마값글(표.get('B4_MonsterRangeDevil_Wave7')), '체력 384 · 속도 3 · 공격 간격 2')) && 같음;
      await verify('여섯째 맵 악마 25종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });
});
