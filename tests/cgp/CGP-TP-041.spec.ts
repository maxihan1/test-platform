import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { type 악마값, 악마값글, 웨이브넘기며악마읽기 } from './helpers/pool-read.helper.js';

const 첫맵 = defineCase({
  tcId: 'CGP-FN-574',
  name: '첫 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 첫 맵 악마 12종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['첫 맵 「소심한 눈사람」 스테이지가 열려 있다'],
  elements: ['monster:B3_MonsterGhostBig_Wave6_boss', 'monster:B3_MonsterGhost_Wave1', 'monster:B3_MonsterGhost_Wave2', 'monster:B3_MonsterGhost_Wave3', 'monster:B3_MonsterGhost_Wave4', 'monster:B3_MonsterGhost_Wave5', 'monster:B3_MonsterGhost_Wave6', 'monster:B3_MonsterRedDevil_Wave2', 'monster:B3_MonsterRedDevil_Wave3', 'monster:B3_MonsterRedDevil_Wave4', 'monster:B3_MonsterRedDevil_Wave5', 'monster:B3_MonsterRedDevil_Wave6'],
  params: null,
  expected: null,
});

const 둘째맵 = defineCase({
  tcId: 'CGP-FN-577',
  name: '둘째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 둘째 맵 악마 21종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['둘째 맵 「메리 크리스마스」 스테이지가 열려 있다'],
  elements: ['monster:B2_MonsterSlimeMini_Wave5', 'monster:B2_MonsterSlimeMini_Wave6', 'monster:B3_2_Boss', 'monster:B3_2_MiddleBoss_Wave4', 'monster:B3_2_MonsterGhost_Wave1', 'monster:B3_2_MonsterGhost_Wave2', 'monster:B3_2_MonsterGhost_Wave3', 'monster:B3_2_MonsterGhost_Wave4', 'monster:B3_2_MonsterGhost_Wave5', 'monster:B3_2_MonsterGhost_Wave6', 'monster:B3_2_MonsterRangeDevil_Wave3', 'monster:B3_2_MonsterRangeDevil_Wave4', 'monster:B3_2_MonsterRangeDevil_Wave5', 'monster:B3_2_MonsterRangeDevil_Wave6', 'monster:B3_2_MonsterRedDevil_Wave2', 'monster:B3_2_MonsterRedDevil_Wave3', 'monster:B3_2_MonsterRedDevil_Wave4', 'monster:B3_2_MonsterRedDevil_Wave5', 'monster:B3_2_MonsterRedDevil_Wave6', 'monster:B3_2_MonsterSlime_Wave5', 'monster:B3_2_MonsterSlime_Wave6'],
  params: null,
  expected: null,
});

const 셋째맵 = defineCase({
  tcId: 'CGP-FN-580',
  name: '셋째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽으면 셋째 맵 악마 19종의 체력 · 속도 · 공격 간격이 모두 맞다',
  platforms: ['windows'],
  precondition: ['셋째 맵 「가을 밤의 허수아비」 스테이지가 열려 있다'],
  elements: ['monster:B2_Boss', 'monster:B2_MiddleBoss_Wave4', 'monster:B2_MonsterGhost_Wave1', 'monster:B2_MonsterGhost_Wave2', 'monster:B2_MonsterGhost_Wave3', 'monster:B2_MonsterGhost_Wave4', 'monster:B2_MonsterGhost_Wave5', 'monster:B2_MonsterGhost_Wave6', 'monster:B2_MonsterRangeDevil_Wave3', 'monster:B2_MonsterRangeDevil_Wave4', 'monster:B2_MonsterRangeDevil_Wave5', 'monster:B2_MonsterRangeDevil_Wave6', 'monster:B2_MonsterRedDevil_Wave2', 'monster:B2_MonsterRedDevil_Wave3', 'monster:B2_MonsterRedDevil_Wave4', 'monster:B2_MonsterRedDevil_Wave5', 'monster:B2_MonsterRedDevil_Wave6', 'monster:B2_MonsterSlime_Wave5', 'monster:B2_MonsterSlime_Wave6'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-041',
  name: '맵 악마 표 1 — 첫째 · 둘째 · 셋째 맵',
  platforms: ['windows'],
  precondition: [],
  cases: [첫맵, 둘째맵, 셋째맵],
});

test(procedure, async ({ game }) => {
  await test.case(첫맵, async () => {
    await test.step('첫 맵 「소심한 눈사람」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '소심한 눈사람' });
      await verify('첫 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom3', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('첫 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom3', ['B3_MonsterGhostBig_Wave6_boss', 'B3_MonsterGhost_Wave1', 'B3_MonsterGhost_Wave2', 'B3_MonsterGhost_Wave3', 'B3_MonsterGhost_Wave4', 'B3_MonsterGhost_Wave5', 'B3_MonsterGhost_Wave6', 'B3_MonsterRedDevil_Wave2', 'B3_MonsterRedDevil_Wave3', 'B3_MonsterRedDevil_Wave4', 'B3_MonsterRedDevil_Wave5', 'B3_MonsterRedDevil_Wave6']);
    });
    await test.step('첫 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('첫 맵 6웨이브 보스 큰 유령 값은 체력 1500 · 속도 4 · 공격 간격 2 다', 'monster:B3_MonsterGhostBig_Wave6_boss', 악마값글(표.get('B3_MonsterGhostBig_Wave6_boss')), '체력 1500 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 1웨이브 유령 값은 체력 20 · 속도 3 · 공격 간격 2 다', 'monster:B3_MonsterGhost_Wave1', 악마값글(표.get('B3_MonsterGhost_Wave1')), '체력 20 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 2웨이브 유령 값은 체력 28 · 속도 3 · 공격 간격 2 다', 'monster:B3_MonsterGhost_Wave2', 악마값글(표.get('B3_MonsterGhost_Wave2')), '체력 28 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 3웨이브 유령 값은 체력 39 · 속도 3 · 공격 간격 2 다', 'monster:B3_MonsterGhost_Wave3', 악마값글(표.get('B3_MonsterGhost_Wave3')), '체력 39 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 4웨이브 유령 값은 체력 55 · 속도 4 · 공격 간격 2 다', 'monster:B3_MonsterGhost_Wave4', 악마값글(표.get('B3_MonsterGhost_Wave4')), '체력 55 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 5웨이브 유령 값은 체력 77 · 속도 4 · 공격 간격 2 다', 'monster:B3_MonsterGhost_Wave5', 악마값글(표.get('B3_MonsterGhost_Wave5')), '체력 77 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 6웨이브 유령 값은 체력 108 · 속도 4 · 공격 간격 2 다', 'monster:B3_MonsterGhost_Wave6', 악마값글(표.get('B3_MonsterGhost_Wave6')), '체력 108 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 2웨이브 붉은 악마 값은 체력 14 · 속도 5 · 공격 간격 2 다', 'monster:B3_MonsterRedDevil_Wave2', 악마값글(표.get('B3_MonsterRedDevil_Wave2')), '체력 14 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 3웨이브 붉은 악마 값은 체력 20 · 속도 5 · 공격 간격 2 다', 'monster:B3_MonsterRedDevil_Wave3', 악마값글(표.get('B3_MonsterRedDevil_Wave3')), '체력 20 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 4웨이브 붉은 악마 값은 체력 28 · 속도 6 · 공격 간격 2 다', 'monster:B3_MonsterRedDevil_Wave4', 악마값글(표.get('B3_MonsterRedDevil_Wave4')), '체력 28 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 5웨이브 붉은 악마 값은 체력 39 · 속도 6 · 공격 간격 2 다', 'monster:B3_MonsterRedDevil_Wave5', 악마값글(표.get('B3_MonsterRedDevil_Wave5')), '체력 39 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('첫 맵 6웨이브 붉은 악마 값은 체력 55 · 속도 6 · 공격 간격 2 다', 'monster:B3_MonsterRedDevil_Wave6', 악마값글(표.get('B3_MonsterRedDevil_Wave6')), '체력 55 · 속도 6 · 공격 간격 2')) && 같음;
      await verify('첫 맵 악마 12종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(둘째맵, async () => {
    await test.step('둘째 맵 「메리 크리스마스」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '메리 크리스마스' });
      await verify('둘째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom3_2', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('둘째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom3_2', ['B2_MonsterSlimeMini_Wave5', 'B2_MonsterSlimeMini_Wave6', 'B3_2_Boss', 'B3_2_MiddleBoss_Wave4', 'B3_2_MonsterGhost_Wave1', 'B3_2_MonsterGhost_Wave2', 'B3_2_MonsterGhost_Wave3', 'B3_2_MonsterGhost_Wave4', 'B3_2_MonsterGhost_Wave5', 'B3_2_MonsterGhost_Wave6', 'B3_2_MonsterRangeDevil_Wave3', 'B3_2_MonsterRangeDevil_Wave4', 'B3_2_MonsterRangeDevil_Wave5', 'B3_2_MonsterRangeDevil_Wave6', 'B3_2_MonsterRedDevil_Wave2', 'B3_2_MonsterRedDevil_Wave3', 'B3_2_MonsterRedDevil_Wave4', 'B3_2_MonsterRedDevil_Wave5', 'B3_2_MonsterRedDevil_Wave6', 'B3_2_MonsterSlime_Wave5', 'B3_2_MonsterSlime_Wave6']);
    });
    await test.step('둘째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('둘째 맵 5웨이브 슬라임 B2_MonsterSlimeMini_Wave5 값은 체력 70 · 속도 5 · 공격 간격 2 다', 'monster:B2_MonsterSlimeMini_Wave5', 악마값글(표.get('B2_MonsterSlimeMini_Wave5')), '체력 70 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브 슬라임 B2_MonsterSlimeMini_Wave6 값은 체력 100 · 속도 6 · 공격 간격 2 다', 'monster:B2_MonsterSlimeMini_Wave6', 악마값글(표.get('B2_MonsterSlimeMini_Wave6')), '체력 100 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 보스 값은 체력 2750 · 속도 5 · 공격 간격 1 다', 'monster:B3_2_Boss', 악마값글(표.get('B3_2_Boss')), '체력 2750 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('둘째 맵 4웨이브 중간 보스 값은 체력 300 · 속도 5 · 공격 간격 1 다', 'monster:B3_2_MiddleBoss_Wave4', 악마값글(표.get('B3_2_MiddleBoss_Wave4')), '체력 300 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('둘째 맵 1웨이브 유령 값은 체력 30 · 속도 3 · 공격 간격 2 다', 'monster:B3_2_MonsterGhost_Wave1', 악마값글(표.get('B3_2_MonsterGhost_Wave1')), '체력 30 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 2웨이브 유령 값은 체력 42 · 속도 4 · 공격 간격 2 다', 'monster:B3_2_MonsterGhost_Wave2', 악마값글(표.get('B3_2_MonsterGhost_Wave2')), '체력 42 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 3웨이브 유령 값은 체력 59 · 속도 4 · 공격 간격 2 다', 'monster:B3_2_MonsterGhost_Wave3', 악마값글(표.get('B3_2_MonsterGhost_Wave3')), '체력 59 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 4웨이브 유령 값은 체력 83 · 속도 5 · 공격 간격 2 다', 'monster:B3_2_MonsterGhost_Wave4', 악마값글(표.get('B3_2_MonsterGhost_Wave4')), '체력 83 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 5웨이브 유령 값은 체력 116 · 속도 5 · 공격 간격 2 다', 'monster:B3_2_MonsterGhost_Wave5', 악마값글(표.get('B3_2_MonsterGhost_Wave5')), '체력 116 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브 유령 값은 체력 162 · 속도 5 · 공격 간격 2 다', 'monster:B3_2_MonsterGhost_Wave6', 악마값글(표.get('B3_2_MonsterGhost_Wave6')), '체력 162 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 3웨이브 원거리 악마 값은 체력 70 · 속도 3 · 공격 간격 2 다', 'monster:B3_2_MonsterRangeDevil_Wave3', 악마값글(표.get('B3_2_MonsterRangeDevil_Wave3')), '체력 70 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 4웨이브 원거리 악마 값은 체력 98 · 속도 4 · 공격 간격 2 다', 'monster:B3_2_MonsterRangeDevil_Wave4', 악마값글(표.get('B3_2_MonsterRangeDevil_Wave4')), '체력 98 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 5웨이브 원거리 악마 값은 체력 137 · 속도 4 · 공격 간격 2 다', 'monster:B3_2_MonsterRangeDevil_Wave5', 악마값글(표.get('B3_2_MonsterRangeDevil_Wave5')), '체력 137 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브 원거리 악마 값은 체력 192 · 속도 4 · 공격 간격 2 다', 'monster:B3_2_MonsterRangeDevil_Wave6', 악마값글(표.get('B3_2_MonsterRangeDevil_Wave6')), '체력 192 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 2웨이브 붉은 악마 값은 체력 28 · 속도 6 · 공격 간격 2 다', 'monster:B3_2_MonsterRedDevil_Wave2', 악마값글(표.get('B3_2_MonsterRedDevil_Wave2')), '체력 28 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 3웨이브 붉은 악마 값은 체력 39 · 속도 6 · 공격 간격 2 다', 'monster:B3_2_MonsterRedDevil_Wave3', 악마값글(표.get('B3_2_MonsterRedDevil_Wave3')), '체력 39 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 4웨이브 붉은 악마 값은 체력 55 · 속도 7 · 공격 간격 2 다', 'monster:B3_2_MonsterRedDevil_Wave4', 악마값글(표.get('B3_2_MonsterRedDevil_Wave4')), '체력 55 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 5웨이브 붉은 악마 값은 체력 77 · 속도 7 · 공격 간격 2 다', 'monster:B3_2_MonsterRedDevil_Wave5', 악마값글(표.get('B3_2_MonsterRedDevil_Wave5')), '체력 77 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브 붉은 악마 값은 체력 108 · 속도 7 · 공격 간격 2 다', 'monster:B3_2_MonsterRedDevil_Wave6', 악마값글(표.get('B3_2_MonsterRedDevil_Wave6')), '체력 108 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 5웨이브 슬라임 B3_2_MonsterSlime_Wave5 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B3_2_MonsterSlime_Wave5', 악마값글(표.get('B3_2_MonsterSlime_Wave5')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브 슬라임 B3_2_MonsterSlime_Wave6 값은 체력 200 · 속도 5 · 공격 간격 2 다', 'monster:B3_2_MonsterSlime_Wave6', 악마값글(표.get('B3_2_MonsterSlime_Wave6')), '체력 200 · 속도 5 · 공격 간격 2')) && 같음;
      await verify('둘째 맵 악마 21종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });

  await test.case(셋째맵, async () => {
    await test.step('셋째 맵 「가을 밤의 허수아비」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '가을 밤의 허수아비' });
      await verify('셋째 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom2', { blocker: true });
    });
    let 표 = new Map<string, 악마값>();
    await test.step('셋째 맵 웨이브를 넘기며 나오는 악마의 체력 · 속도 · 공격 간격을 읽는다', async () => {
      표 = await 웨이브넘기며악마읽기(game, 'BossRoom2', ['B2_Boss', 'B2_MiddleBoss_Wave4', 'B2_MonsterGhost_Wave1', 'B2_MonsterGhost_Wave2', 'B2_MonsterGhost_Wave3', 'B2_MonsterGhost_Wave4', 'B2_MonsterGhost_Wave5', 'B2_MonsterGhost_Wave6', 'B2_MonsterRangeDevil_Wave3', 'B2_MonsterRangeDevil_Wave4', 'B2_MonsterRangeDevil_Wave5', 'B2_MonsterRangeDevil_Wave6', 'B2_MonsterRedDevil_Wave2', 'B2_MonsterRedDevil_Wave3', 'B2_MonsterRedDevil_Wave4', 'B2_MonsterRedDevil_Wave5', 'B2_MonsterRedDevil_Wave6', 'B2_MonsterSlime_Wave5', 'B2_MonsterSlime_Wave6']);
    });
    await test.step('셋째 맵 악마 값을 확인한다', async () => {
      let 같음 = true;
      같음 = (await verify.element('셋째 맵 보스 값은 체력 2750 · 속도 5 · 공격 간격 1 다', 'monster:B2_Boss', 악마값글(표.get('B2_Boss')), '체력 2750 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('셋째 맵 4웨이브 중간 보스 값은 체력 300 · 속도 5 · 공격 간격 1 다', 'monster:B2_MiddleBoss_Wave4', 악마값글(표.get('B2_MiddleBoss_Wave4')), '체력 300 · 속도 5 · 공격 간격 1')) && 같음;
      같음 = (await verify.element('셋째 맵 1웨이브 유령 값은 체력 30 · 속도 3 · 공격 간격 2 다', 'monster:B2_MonsterGhost_Wave1', 악마값글(표.get('B2_MonsterGhost_Wave1')), '체력 30 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 2웨이브 유령 값은 체력 42 · 속도 4 · 공격 간격 2 다', 'monster:B2_MonsterGhost_Wave2', 악마값글(표.get('B2_MonsterGhost_Wave2')), '체력 42 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 3웨이브 유령 값은 체력 59 · 속도 4 · 공격 간격 2 다', 'monster:B2_MonsterGhost_Wave3', 악마값글(표.get('B2_MonsterGhost_Wave3')), '체력 59 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 4웨이브 유령 값은 체력 83 · 속도 5 · 공격 간격 2 다', 'monster:B2_MonsterGhost_Wave4', 악마값글(표.get('B2_MonsterGhost_Wave4')), '체력 83 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 5웨이브 유령 값은 체력 116 · 속도 5 · 공격 간격 2 다', 'monster:B2_MonsterGhost_Wave5', 악마값글(표.get('B2_MonsterGhost_Wave5')), '체력 116 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 6웨이브 유령 값은 체력 116 · 속도 5 · 공격 간격 2 다', 'monster:B2_MonsterGhost_Wave6', 악마값글(표.get('B2_MonsterGhost_Wave6')), '체력 116 · 속도 5 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 3웨이브 원거리 악마 값은 체력 70 · 속도 3 · 공격 간격 2 다', 'monster:B2_MonsterRangeDevil_Wave3', 악마값글(표.get('B2_MonsterRangeDevil_Wave3')), '체력 70 · 속도 3 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 4웨이브 원거리 악마 값은 체력 98 · 속도 4 · 공격 간격 2 다', 'monster:B2_MonsterRangeDevil_Wave4', 악마값글(표.get('B2_MonsterRangeDevil_Wave4')), '체력 98 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 5웨이브 원거리 악마 값은 체력 137 · 속도 4 · 공격 간격 2 다', 'monster:B2_MonsterRangeDevil_Wave5', 악마값글(표.get('B2_MonsterRangeDevil_Wave5')), '체력 137 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 6웨이브 원거리 악마 값은 체력 192 · 속도 4 · 공격 간격 2 다', 'monster:B2_MonsterRangeDevil_Wave6', 악마값글(표.get('B2_MonsterRangeDevil_Wave6')), '체력 192 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 2웨이브 붉은 악마 값은 체력 28 · 속도 6 · 공격 간격 2 다', 'monster:B2_MonsterRedDevil_Wave2', 악마값글(표.get('B2_MonsterRedDevil_Wave2')), '체력 28 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 3웨이브 붉은 악마 값은 체력 39 · 속도 6 · 공격 간격 2 다', 'monster:B2_MonsterRedDevil_Wave3', 악마값글(표.get('B2_MonsterRedDevil_Wave3')), '체력 39 · 속도 6 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 4웨이브 붉은 악마 값은 체력 55 · 속도 7 · 공격 간격 2 다', 'monster:B2_MonsterRedDevil_Wave4', 악마값글(표.get('B2_MonsterRedDevil_Wave4')), '체력 55 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 5웨이브 붉은 악마 값은 체력 77 · 속도 7 · 공격 간격 2 다', 'monster:B2_MonsterRedDevil_Wave5', 악마값글(표.get('B2_MonsterRedDevil_Wave5')), '체력 77 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 6웨이브 붉은 악마 값은 체력 108 · 속도 7 · 공격 간격 2 다', 'monster:B2_MonsterRedDevil_Wave6', 악마값글(표.get('B2_MonsterRedDevil_Wave6')), '체력 108 · 속도 7 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 5웨이브 슬라임 값은 체력 140 · 속도 4 · 공격 간격 2 다', 'monster:B2_MonsterSlime_Wave5', 악마값글(표.get('B2_MonsterSlime_Wave5')), '체력 140 · 속도 4 · 공격 간격 2')) && 같음;
      같음 = (await verify.element('셋째 맵 6웨이브 슬라임 값은 체력 200 · 속도 5 · 공격 간격 2 다', 'monster:B2_MonsterSlime_Wave6', 악마값글(표.get('B2_MonsterSlime_Wave6')), '체력 200 · 속도 5 · 공격 간격 2')) && 같음;
      await verify('셋째 맵 악마 19종의 체력 · 속도 · 공격 간격이 모두 맞다', 같음, true);
    });
  });
});
