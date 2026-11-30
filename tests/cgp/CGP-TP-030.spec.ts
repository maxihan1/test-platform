import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  미리보기닫기,
  시작고기읽기,
  쉬는시간표,
  웨이브글정렬,
  웨이브표,
  출현기값,
  틀읽기,
  틀보스인가,
} from './helpers/case-plant.helper.js';
import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';

const 첫악마 = defineCase({
  tcId: 'CGP-FN-824',
  name: '첫 맵 「소심한 눈사람」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['첫 맵에 들어가 있다'],
  elements: ['monster:B3_MonsterGhostBig_Wave6_boss', 'monster:B3_MonsterGhost_Wave1', 'monster:B3_MonsterGhost_Wave2', 'monster:B3_MonsterGhost_Wave3', 'monster:B3_MonsterGhost_Wave4', 'monster:B3_MonsterGhost_Wave5', 'monster:B3_MonsterGhost_Wave6', 'monster:B3_MonsterRedDevil_Wave2', 'monster:B3_MonsterRedDevil_Wave3', 'monster:B3_MonsterRedDevil_Wave4', 'monster:B3_MonsterRedDevil_Wave5', 'monster:B3_MonsterRedDevil_Wave6'],
  params: null,
  expected: null,
});

const 첫웨이브 = defineCase({
  tcId: 'CGP-FN-835',
  name: '첫 맵 「소심한 눈사람」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
  platforms: ['windows'],
  precondition: ['첫 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom3'],
  params: null,
  expected: null,
});

const 첫보스 = defineCase({
  tcId: 'CGP-FN-651',
  name: '첫 맵 웨이브 표를 읽으면 마지막 웨이브에 보스 악마가 들어 있다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['첫 맵에 들어가 있다'],
  elements: ['monster:B3_MonsterGhostBig_Wave6_boss'],
  params: null,
  expected: null,
});

const 둘째악마 = defineCase({
  tcId: 'CGP-FN-825',
  name: '둘째 맵 「메리 크리스마스」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['둘째 맵에 들어가 있다'],
  elements: ['monster:B2_MonsterSlimeMini_Wave5', 'monster:B2_MonsterSlimeMini_Wave6', 'monster:B3_2_Boss', 'monster:B3_2_MiddleBoss_Wave4', 'monster:B3_2_MonsterGhost_Wave1', 'monster:B3_2_MonsterGhost_Wave2', 'monster:B3_2_MonsterGhost_Wave3', 'monster:B3_2_MonsterGhost_Wave4', 'monster:B3_2_MonsterGhost_Wave5', 'monster:B3_2_MonsterGhost_Wave6', 'monster:B3_2_MonsterRangeDevil_Wave3', 'monster:B3_2_MonsterRangeDevil_Wave4', 'monster:B3_2_MonsterRangeDevil_Wave5', 'monster:B3_2_MonsterRangeDevil_Wave6', 'monster:B3_2_MonsterRedDevil_Wave2', 'monster:B3_2_MonsterRedDevil_Wave3', 'monster:B3_2_MonsterRedDevil_Wave4', 'monster:B3_2_MonsterRedDevil_Wave5', 'monster:B3_2_MonsterRedDevil_Wave6', 'monster:B3_2_MonsterSlime_Wave5', 'monster:B3_2_MonsterSlime_Wave6'],
  params: null,
  expected: null,
});

const 둘째웨이브 = defineCase({
  tcId: 'CGP-FN-836',
  name: '둘째 맵 「메리 크리스마스」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
  platforms: ['windows'],
  precondition: ['둘째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom3_2'],
  params: null,
  expected: null,
});

const 셋째악마 = defineCase({
  tcId: 'CGP-FN-826',
  name: '셋째 맵 「가을 밤의 허수아비」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['셋째 맵에 들어가 있다'],
  elements: ['monster:B2_Boss', 'monster:B2_MiddleBoss_Wave4', 'monster:B2_MonsterGhost_Wave1', 'monster:B2_MonsterGhost_Wave2', 'monster:B2_MonsterGhost_Wave3', 'monster:B2_MonsterGhost_Wave4', 'monster:B2_MonsterGhost_Wave5', 'monster:B2_MonsterGhost_Wave6', 'monster:B2_MonsterRangeDevil_Wave3', 'monster:B2_MonsterRangeDevil_Wave4', 'monster:B2_MonsterRangeDevil_Wave5', 'monster:B2_MonsterRangeDevil_Wave6', 'monster:B2_MonsterRedDevil_Wave2', 'monster:B2_MonsterRedDevil_Wave3', 'monster:B2_MonsterRedDevil_Wave4', 'monster:B2_MonsterRedDevil_Wave5', 'monster:B2_MonsterRedDevil_Wave6', 'monster:B2_MonsterSlime_Wave5', 'monster:B2_MonsterSlime_Wave6'],
  params: null,
  expected: null,
});

const 셋째웨이브 = defineCase({
  tcId: 'CGP-FN-837',
  name: '셋째 맵 「가을 밤의 허수아비」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
  platforms: ['windows'],
  precondition: ['셋째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom2'],
  params: null,
  expected: null,
});

const 셋째시작고기 = defineCase({
  tcId: 'CGP-FN-753',
  name: '셋째 맵에 들어가면 판을 시작한 직후 고기는 그 맵의 악마 길 수 × 10 이다',
  platforms: ['windows'],
  precondition: ['셋째 맵에 막 들어갔다'],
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
  cases: [첫악마, 첫웨이브, 첫보스, 둘째악마, 둘째웨이브, 셋째악마, 셋째웨이브, 셋째시작고기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(첫악마, async () => {
    await test.step('첫 맵을 준비한다', async () => {
      const 판 = await 판에들어가기(game);
      await verify('첫 맵에 들어가 있다', await 판.열렸나(), true, { blocker: true });
    });
    await test.step('첫 맵 악마 값을 읽는다', async () => {
      let 같음 = true;
      const B3_MonsterGhostBig_Wave6_boss = [await 틀읽기(game, 'B3_MonsterGhostBig_Wave6_boss', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhostBig_Wave6_boss', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhostBig_Wave6_boss', 'AttackTime')];
      같음 = (await verify.element('6웨이브 보스 큰 유령(B3_MonsterGhostBig_Wave6_boss) 체력은 악마 표와 같다', 'monster:B3_MonsterGhostBig_Wave6_boss', B3_MonsterGhostBig_Wave6_boss[0], 1500)) && 같음;
      같음 = (await verify.element('6웨이브 보스 큰 유령(B3_MonsterGhostBig_Wave6_boss) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhostBig_Wave6_boss', B3_MonsterGhostBig_Wave6_boss[1], 4)) && 같음;
      같음 = (await verify.element('6웨이브 보스 큰 유령(B3_MonsterGhostBig_Wave6_boss) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhostBig_Wave6_boss', B3_MonsterGhostBig_Wave6_boss[2], 2)) && 같음;
      const B3_MonsterGhost_Wave1 = [await 틀읽기(game, 'B3_MonsterGhost_Wave1', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhost_Wave1', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhost_Wave1', 'AttackTime')];
      같음 = (await verify.element('1웨이브 유령(B3_MonsterGhost_Wave1) 체력은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave1', B3_MonsterGhost_Wave1[0], 20)) && 같음;
      같음 = (await verify.element('1웨이브 유령(B3_MonsterGhost_Wave1) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhost_Wave1', B3_MonsterGhost_Wave1[1], 3)) && 같음;
      같음 = (await verify.element('1웨이브 유령(B3_MonsterGhost_Wave1) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave1', B3_MonsterGhost_Wave1[2], 2)) && 같음;
      const B3_MonsterGhost_Wave2 = [await 틀읽기(game, 'B3_MonsterGhost_Wave2', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhost_Wave2', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhost_Wave2', 'AttackTime')];
      같음 = (await verify.element('2웨이브 유령(B3_MonsterGhost_Wave2) 체력은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave2', B3_MonsterGhost_Wave2[0], 28)) && 같음;
      같음 = (await verify.element('2웨이브 유령(B3_MonsterGhost_Wave2) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhost_Wave2', B3_MonsterGhost_Wave2[1], 3)) && 같음;
      같음 = (await verify.element('2웨이브 유령(B3_MonsterGhost_Wave2) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave2', B3_MonsterGhost_Wave2[2], 2)) && 같음;
      const B3_MonsterGhost_Wave3 = [await 틀읽기(game, 'B3_MonsterGhost_Wave3', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhost_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhost_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 유령(B3_MonsterGhost_Wave3) 체력은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave3', B3_MonsterGhost_Wave3[0], 39)) && 같음;
      같음 = (await verify.element('3웨이브 유령(B3_MonsterGhost_Wave3) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhost_Wave3', B3_MonsterGhost_Wave3[1], 3)) && 같음;
      같음 = (await verify.element('3웨이브 유령(B3_MonsterGhost_Wave3) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave3', B3_MonsterGhost_Wave3[2], 2)) && 같음;
      const B3_MonsterGhost_Wave4 = [await 틀읽기(game, 'B3_MonsterGhost_Wave4', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhost_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhost_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 유령(B3_MonsterGhost_Wave4) 체력은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave4', B3_MonsterGhost_Wave4[0], 55)) && 같음;
      같음 = (await verify.element('4웨이브 유령(B3_MonsterGhost_Wave4) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhost_Wave4', B3_MonsterGhost_Wave4[1], 4)) && 같음;
      같음 = (await verify.element('4웨이브 유령(B3_MonsterGhost_Wave4) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave4', B3_MonsterGhost_Wave4[2], 2)) && 같음;
      const B3_MonsterGhost_Wave5 = [await 틀읽기(game, 'B3_MonsterGhost_Wave5', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhost_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhost_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 유령(B3_MonsterGhost_Wave5) 체력은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave5', B3_MonsterGhost_Wave5[0], 77)) && 같음;
      같음 = (await verify.element('5웨이브 유령(B3_MonsterGhost_Wave5) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhost_Wave5', B3_MonsterGhost_Wave5[1], 4)) && 같음;
      같음 = (await verify.element('5웨이브 유령(B3_MonsterGhost_Wave5) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave5', B3_MonsterGhost_Wave5[2], 2)) && 같음;
      const B3_MonsterGhost_Wave6 = [await 틀읽기(game, 'B3_MonsterGhost_Wave6', 'MaxHP'), await 틀읽기(game, 'B3_MonsterGhost_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterGhost_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 유령(B3_MonsterGhost_Wave6) 체력은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave6', B3_MonsterGhost_Wave6[0], 108)) && 같음;
      같음 = (await verify.element('6웨이브 유령(B3_MonsterGhost_Wave6) 빠르기는 악마 표와 같다', 'monster:B3_MonsterGhost_Wave6', B3_MonsterGhost_Wave6[1], 4)) && 같음;
      같음 = (await verify.element('6웨이브 유령(B3_MonsterGhost_Wave6) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterGhost_Wave6', B3_MonsterGhost_Wave6[2], 2)) && 같음;
      const B3_MonsterRedDevil_Wave2 = [await 틀읽기(game, 'B3_MonsterRedDevil_Wave2', 'MaxHP'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave2', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave2', 'AttackTime')];
      같음 = (await verify.element('2웨이브 붉은 악마(B3_MonsterRedDevil_Wave2) 체력은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave2', B3_MonsterRedDevil_Wave2[0], 14)) && 같음;
      같음 = (await verify.element('2웨이브 붉은 악마(B3_MonsterRedDevil_Wave2) 빠르기는 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave2', B3_MonsterRedDevil_Wave2[1], 5)) && 같음;
      같음 = (await verify.element('2웨이브 붉은 악마(B3_MonsterRedDevil_Wave2) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave2', B3_MonsterRedDevil_Wave2[2], 2)) && 같음;
      const B3_MonsterRedDevil_Wave3 = [await 틀읽기(game, 'B3_MonsterRedDevil_Wave3', 'MaxHP'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 붉은 악마(B3_MonsterRedDevil_Wave3) 체력은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave3', B3_MonsterRedDevil_Wave3[0], 20)) && 같음;
      같음 = (await verify.element('3웨이브 붉은 악마(B3_MonsterRedDevil_Wave3) 빠르기는 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave3', B3_MonsterRedDevil_Wave3[1], 5)) && 같음;
      같음 = (await verify.element('3웨이브 붉은 악마(B3_MonsterRedDevil_Wave3) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave3', B3_MonsterRedDevil_Wave3[2], 2)) && 같음;
      const B3_MonsterRedDevil_Wave4 = [await 틀읽기(game, 'B3_MonsterRedDevil_Wave4', 'MaxHP'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 붉은 악마(B3_MonsterRedDevil_Wave4) 체력은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave4', B3_MonsterRedDevil_Wave4[0], 28)) && 같음;
      같음 = (await verify.element('4웨이브 붉은 악마(B3_MonsterRedDevil_Wave4) 빠르기는 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave4', B3_MonsterRedDevil_Wave4[1], 6)) && 같음;
      같음 = (await verify.element('4웨이브 붉은 악마(B3_MonsterRedDevil_Wave4) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave4', B3_MonsterRedDevil_Wave4[2], 2)) && 같음;
      const B3_MonsterRedDevil_Wave5 = [await 틀읽기(game, 'B3_MonsterRedDevil_Wave5', 'MaxHP'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 붉은 악마(B3_MonsterRedDevil_Wave5) 체력은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave5', B3_MonsterRedDevil_Wave5[0], 39)) && 같음;
      같음 = (await verify.element('5웨이브 붉은 악마(B3_MonsterRedDevil_Wave5) 빠르기는 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave5', B3_MonsterRedDevil_Wave5[1], 6)) && 같음;
      같음 = (await verify.element('5웨이브 붉은 악마(B3_MonsterRedDevil_Wave5) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave5', B3_MonsterRedDevil_Wave5[2], 2)) && 같음;
      const B3_MonsterRedDevil_Wave6 = [await 틀읽기(game, 'B3_MonsterRedDevil_Wave6', 'MaxHP'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B3_MonsterRedDevil_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 붉은 악마(B3_MonsterRedDevil_Wave6) 체력은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave6', B3_MonsterRedDevil_Wave6[0], 55)) && 같음;
      같음 = (await verify.element('6웨이브 붉은 악마(B3_MonsterRedDevil_Wave6) 빠르기는 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave6', B3_MonsterRedDevil_Wave6[1], 6)) && 같음;
      같음 = (await verify.element('6웨이브 붉은 악마(B3_MonsterRedDevil_Wave6) 공격 간격은 악마 표와 같다', 'monster:B3_MonsterRedDevil_Wave6', B3_MonsterRedDevil_Wave6[2], 2)) && 같음;
      await verify('첫 맵 「소심한 눈사람」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', 같음, true);
    });
  });

  await test.case(첫웨이브, async () => {
    await test.step('첫 맵 출현기를 읽을 판을 준비한다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3') await 판에들어가기(game, { 맵: '소심한 눈사람' });
      await verify('첫 맵에 들어가 있다', await 지금장면(game), 'BossRoom3', { blocker: true });
    });
    await test.step('첫 맵 출현기 웨이브 값을 읽는다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 카운트다운 = await 출현기값(game, 'PreTime');
      const 길당고기 = await 출현기값(game, 'StartMeatPerLane');
      const 쉬는시간 = (await 쉬는시간표(game)).join(' · ');
      const 줄 = await 웨이브표(game);
      let 같음 = true;
      같음 = (await verify.element('첫 맵 길 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 길수, 2)) && 같음;
      같음 = (await verify.element('첫 맵 카운트다운이 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 카운트다운, 15)) && 같음;
      같음 = (await verify.element('첫 맵 길마다 시작 고기가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 길당고기, 10)) && 같음;
      같음 = (await verify.element('첫 맵 쉬는 시간이 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 쉬는시간, '15 · 10 · 10 · 10')) && 같음;
      같음 = (await verify.element('첫 맵 1웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 줄[0], 웨이브글정렬('유령 15'))) && 같음;
      같음 = (await verify.element('첫 맵 2웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 줄[1], 웨이브글정렬('유령 20 · 빨간 악마 5'))) && 같음;
      같음 = (await verify.element('첫 맵 3웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 줄[2], 웨이브글정렬('유령 25 · 빨간 악마 10'))) && 같음;
      같음 = (await verify.element('첫 맵 4웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 줄[3], 웨이브글정렬('유령 30 · 빨간 악마 13'))) && 같음;
      같음 = (await verify.element('첫 맵 5웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 줄[4], 웨이브글정렬('유령 35 · 빨간 악마 15'))) && 같음;
      같음 = (await verify.element('첫 맵 6웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3', 줄[5], 웨이브글정렬('유령 40 · 빨간 악마 20'))) && 같음;
      await verify('첫 맵 「소심한 눈사람」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', 같음, true);
    });
  });

  await test.case(첫보스, async () => {
    await test.step('첫 맵 마지막 웨이브 자료를 읽는다', async () => {
      const 같음 = await verify.element('6웨이브 보스 큰 유령(B3_MonsterGhostBig_Wave6_boss)이 보스다', 'monster:B3_MonsterGhostBig_Wave6_boss', await 틀보스인가(game, 'B3_MonsterGhostBig_Wave6_boss'), true);
      await verify('첫 맵 웨이브 표를 읽으면 마지막 웨이브에 보스 악마가 들어 있다', 같음, true);
    });
  });

  await test.case(둘째악마, async () => {
    await test.step('둘째 맵을 준비한다', async () => {
      const 판 = await 판에들어가기(game, { 맵: '메리 크리스마스' });
      await verify('둘째 맵에 들어가 있다', await 판.열렸나(), true, { blocker: true });
    });
    await test.step('둘째 맵 악마 값을 읽는다', async () => {
      let 같음 = true;
      const B2_MonsterSlimeMini_Wave5 = [await 틀읽기(game, 'B2_MonsterSlimeMini_Wave5', 'MaxHP'), await 틀읽기(game, 'B2_MonsterSlimeMini_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterSlimeMini_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 작은 슬라임(B2_MonsterSlimeMini_Wave5) 체력은 악마 표와 같다', 'monster:B2_MonsterSlimeMini_Wave5', B2_MonsterSlimeMini_Wave5[0], 70)) && 같음;
      같음 = (await verify.element('5웨이브 작은 슬라임(B2_MonsterSlimeMini_Wave5) 빠르기는 악마 표와 같다', 'monster:B2_MonsterSlimeMini_Wave5', B2_MonsterSlimeMini_Wave5[1], 5)) && 같음;
      같음 = (await verify.element('5웨이브 작은 슬라임(B2_MonsterSlimeMini_Wave5) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterSlimeMini_Wave5', B2_MonsterSlimeMini_Wave5[2], 2)) && 같음;
      const B2_MonsterSlimeMini_Wave6 = [await 틀읽기(game, 'B2_MonsterSlimeMini_Wave6', 'MaxHP'), await 틀읽기(game, 'B2_MonsterSlimeMini_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterSlimeMini_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 작은 슬라임(B2_MonsterSlimeMini_Wave6) 체력은 악마 표와 같다', 'monster:B2_MonsterSlimeMini_Wave6', B2_MonsterSlimeMini_Wave6[0], 100)) && 같음;
      같음 = (await verify.element('6웨이브 작은 슬라임(B2_MonsterSlimeMini_Wave6) 빠르기는 악마 표와 같다', 'monster:B2_MonsterSlimeMini_Wave6', B2_MonsterSlimeMini_Wave6[1], 6)) && 같음;
      같음 = (await verify.element('6웨이브 작은 슬라임(B2_MonsterSlimeMini_Wave6) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterSlimeMini_Wave6', B2_MonsterSlimeMini_Wave6[2], 2)) && 같음;
      const B3_2_Boss = [await 틀읽기(game, 'B3_2_Boss', 'MaxHP'), await 틀읽기(game, 'B3_2_Boss', 'MaxSpeed'), await 틀읽기(game, 'B3_2_Boss', 'AttackTime')];
      같음 = (await verify.element('보스(B3_2_Boss) 체력은 악마 표와 같다', 'monster:B3_2_Boss', B3_2_Boss[0], 2750)) && 같음;
      같음 = (await verify.element('보스(B3_2_Boss) 빠르기는 악마 표와 같다', 'monster:B3_2_Boss', B3_2_Boss[1], 5)) && 같음;
      같음 = (await verify.element('보스(B3_2_Boss) 공격 간격은 악마 표와 같다', 'monster:B3_2_Boss', B3_2_Boss[2], 1)) && 같음;
      const B3_2_MiddleBoss_Wave4 = [await 틀읽기(game, 'B3_2_MiddleBoss_Wave4', 'MaxHP'), await 틀읽기(game, 'B3_2_MiddleBoss_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MiddleBoss_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 중간 보스(B3_2_MiddleBoss_Wave4) 체력은 악마 표와 같다', 'monster:B3_2_MiddleBoss_Wave4', B3_2_MiddleBoss_Wave4[0], 300)) && 같음;
      같음 = (await verify.element('4웨이브 중간 보스(B3_2_MiddleBoss_Wave4) 빠르기는 악마 표와 같다', 'monster:B3_2_MiddleBoss_Wave4', B3_2_MiddleBoss_Wave4[1], 5)) && 같음;
      같음 = (await verify.element('4웨이브 중간 보스(B3_2_MiddleBoss_Wave4) 공격 간격은 악마 표와 같다', 'monster:B3_2_MiddleBoss_Wave4', B3_2_MiddleBoss_Wave4[2], 1)) && 같음;
      const B3_2_MonsterGhost_Wave1 = [await 틀읽기(game, 'B3_2_MonsterGhost_Wave1', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave1', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave1', 'AttackTime')];
      같음 = (await verify.element('1웨이브 유령(B3_2_MonsterGhost_Wave1) 체력은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave1', B3_2_MonsterGhost_Wave1[0], 30)) && 같음;
      같음 = (await verify.element('1웨이브 유령(B3_2_MonsterGhost_Wave1) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave1', B3_2_MonsterGhost_Wave1[1], 3)) && 같음;
      같음 = (await verify.element('1웨이브 유령(B3_2_MonsterGhost_Wave1) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave1', B3_2_MonsterGhost_Wave1[2], 2)) && 같음;
      const B3_2_MonsterGhost_Wave2 = [await 틀읽기(game, 'B3_2_MonsterGhost_Wave2', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave2', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave2', 'AttackTime')];
      같음 = (await verify.element('2웨이브 유령(B3_2_MonsterGhost_Wave2) 체력은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave2', B3_2_MonsterGhost_Wave2[0], 42)) && 같음;
      같음 = (await verify.element('2웨이브 유령(B3_2_MonsterGhost_Wave2) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave2', B3_2_MonsterGhost_Wave2[1], 4)) && 같음;
      같음 = (await verify.element('2웨이브 유령(B3_2_MonsterGhost_Wave2) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave2', B3_2_MonsterGhost_Wave2[2], 2)) && 같음;
      const B3_2_MonsterGhost_Wave3 = [await 틀읽기(game, 'B3_2_MonsterGhost_Wave3', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 유령(B3_2_MonsterGhost_Wave3) 체력은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave3', B3_2_MonsterGhost_Wave3[0], 59)) && 같음;
      같음 = (await verify.element('3웨이브 유령(B3_2_MonsterGhost_Wave3) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave3', B3_2_MonsterGhost_Wave3[1], 4)) && 같음;
      같음 = (await verify.element('3웨이브 유령(B3_2_MonsterGhost_Wave3) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave3', B3_2_MonsterGhost_Wave3[2], 2)) && 같음;
      const B3_2_MonsterGhost_Wave4 = [await 틀읽기(game, 'B3_2_MonsterGhost_Wave4', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 유령(B3_2_MonsterGhost_Wave4) 체력은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave4', B3_2_MonsterGhost_Wave4[0], 83)) && 같음;
      같음 = (await verify.element('4웨이브 유령(B3_2_MonsterGhost_Wave4) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave4', B3_2_MonsterGhost_Wave4[1], 5)) && 같음;
      같음 = (await verify.element('4웨이브 유령(B3_2_MonsterGhost_Wave4) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave4', B3_2_MonsterGhost_Wave4[2], 2)) && 같음;
      const B3_2_MonsterGhost_Wave5 = [await 틀읽기(game, 'B3_2_MonsterGhost_Wave5', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 유령(B3_2_MonsterGhost_Wave5) 체력은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave5', B3_2_MonsterGhost_Wave5[0], 116)) && 같음;
      같음 = (await verify.element('5웨이브 유령(B3_2_MonsterGhost_Wave5) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave5', B3_2_MonsterGhost_Wave5[1], 5)) && 같음;
      같음 = (await verify.element('5웨이브 유령(B3_2_MonsterGhost_Wave5) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave5', B3_2_MonsterGhost_Wave5[2], 2)) && 같음;
      const B3_2_MonsterGhost_Wave6 = [await 틀읽기(game, 'B3_2_MonsterGhost_Wave6', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterGhost_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 유령(B3_2_MonsterGhost_Wave6) 체력은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave6', B3_2_MonsterGhost_Wave6[0], 162)) && 같음;
      같음 = (await verify.element('6웨이브 유령(B3_2_MonsterGhost_Wave6) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave6', B3_2_MonsterGhost_Wave6[1], 5)) && 같음;
      같음 = (await verify.element('6웨이브 유령(B3_2_MonsterGhost_Wave6) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterGhost_Wave6', B3_2_MonsterGhost_Wave6[2], 2)) && 같음;
      const B3_2_MonsterRangeDevil_Wave3 = [await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave3', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave3) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave3', B3_2_MonsterRangeDevil_Wave3[0], 70)) && 같음;
      같음 = (await verify.element('3웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave3) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave3', B3_2_MonsterRangeDevil_Wave3[1], 3)) && 같음;
      같음 = (await verify.element('3웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave3) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave3', B3_2_MonsterRangeDevil_Wave3[2], 2)) && 같음;
      const B3_2_MonsterRangeDevil_Wave4 = [await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave4', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave4) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave4', B3_2_MonsterRangeDevil_Wave4[0], 98)) && 같음;
      같음 = (await verify.element('4웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave4) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave4', B3_2_MonsterRangeDevil_Wave4[1], 4)) && 같음;
      같음 = (await verify.element('4웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave4) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave4', B3_2_MonsterRangeDevil_Wave4[2], 2)) && 같음;
      const B3_2_MonsterRangeDevil_Wave5 = [await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave5', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave5) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave5', B3_2_MonsterRangeDevil_Wave5[0], 137)) && 같음;
      같음 = (await verify.element('5웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave5) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave5', B3_2_MonsterRangeDevil_Wave5[1], 4)) && 같음;
      같음 = (await verify.element('5웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave5) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave5', B3_2_MonsterRangeDevil_Wave5[2], 2)) && 같음;
      const B3_2_MonsterRangeDevil_Wave6 = [await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave6', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRangeDevil_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave6) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave6', B3_2_MonsterRangeDevil_Wave6[0], 192)) && 같음;
      같음 = (await verify.element('6웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave6) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave6', B3_2_MonsterRangeDevil_Wave6[1], 4)) && 같음;
      같음 = (await verify.element('6웨이브 원거리 악마(B3_2_MonsterRangeDevil_Wave6) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRangeDevil_Wave6', B3_2_MonsterRangeDevil_Wave6[2], 2)) && 같음;
      const B3_2_MonsterRedDevil_Wave2 = [await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave2', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave2', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave2', 'AttackTime')];
      같음 = (await verify.element('2웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave2) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave2', B3_2_MonsterRedDevil_Wave2[0], 28)) && 같음;
      같음 = (await verify.element('2웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave2) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave2', B3_2_MonsterRedDevil_Wave2[1], 6)) && 같음;
      같음 = (await verify.element('2웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave2) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave2', B3_2_MonsterRedDevil_Wave2[2], 2)) && 같음;
      const B3_2_MonsterRedDevil_Wave3 = [await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave3', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave3) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave3', B3_2_MonsterRedDevil_Wave3[0], 39)) && 같음;
      같음 = (await verify.element('3웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave3) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave3', B3_2_MonsterRedDevil_Wave3[1], 6)) && 같음;
      같음 = (await verify.element('3웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave3) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave3', B3_2_MonsterRedDevil_Wave3[2], 2)) && 같음;
      const B3_2_MonsterRedDevil_Wave4 = [await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave4', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave4) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave4', B3_2_MonsterRedDevil_Wave4[0], 55)) && 같음;
      같음 = (await verify.element('4웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave4) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave4', B3_2_MonsterRedDevil_Wave4[1], 7)) && 같음;
      같음 = (await verify.element('4웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave4) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave4', B3_2_MonsterRedDevil_Wave4[2], 2)) && 같음;
      const B3_2_MonsterRedDevil_Wave5 = [await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave5', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave5) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave5', B3_2_MonsterRedDevil_Wave5[0], 77)) && 같음;
      같음 = (await verify.element('5웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave5) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave5', B3_2_MonsterRedDevil_Wave5[1], 7)) && 같음;
      같음 = (await verify.element('5웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave5) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave5', B3_2_MonsterRedDevil_Wave5[2], 2)) && 같음;
      const B3_2_MonsterRedDevil_Wave6 = [await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave6', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterRedDevil_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave6) 체력은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave6', B3_2_MonsterRedDevil_Wave6[0], 108)) && 같음;
      같음 = (await verify.element('6웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave6) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave6', B3_2_MonsterRedDevil_Wave6[1], 7)) && 같음;
      같음 = (await verify.element('6웨이브 붉은 악마(B3_2_MonsterRedDevil_Wave6) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterRedDevil_Wave6', B3_2_MonsterRedDevil_Wave6[2], 2)) && 같음;
      const B3_2_MonsterSlime_Wave5 = [await 틀읽기(game, 'B3_2_MonsterSlime_Wave5', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterSlime_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterSlime_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 슬라임(B3_2_MonsterSlime_Wave5) 체력은 악마 표와 같다', 'monster:B3_2_MonsterSlime_Wave5', B3_2_MonsterSlime_Wave5[0], 140)) && 같음;
      같음 = (await verify.element('5웨이브 슬라임(B3_2_MonsterSlime_Wave5) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterSlime_Wave5', B3_2_MonsterSlime_Wave5[1], 4)) && 같음;
      같음 = (await verify.element('5웨이브 슬라임(B3_2_MonsterSlime_Wave5) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterSlime_Wave5', B3_2_MonsterSlime_Wave5[2], 2)) && 같음;
      const B3_2_MonsterSlime_Wave6 = [await 틀읽기(game, 'B3_2_MonsterSlime_Wave6', 'MaxHP'), await 틀읽기(game, 'B3_2_MonsterSlime_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B3_2_MonsterSlime_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 슬라임(B3_2_MonsterSlime_Wave6) 체력은 악마 표와 같다', 'monster:B3_2_MonsterSlime_Wave6', B3_2_MonsterSlime_Wave6[0], 200)) && 같음;
      같음 = (await verify.element('6웨이브 슬라임(B3_2_MonsterSlime_Wave6) 빠르기는 악마 표와 같다', 'monster:B3_2_MonsterSlime_Wave6', B3_2_MonsterSlime_Wave6[1], 5)) && 같음;
      같음 = (await verify.element('6웨이브 슬라임(B3_2_MonsterSlime_Wave6) 공격 간격은 악마 표와 같다', 'monster:B3_2_MonsterSlime_Wave6', B3_2_MonsterSlime_Wave6[2], 2)) && 같음;
      await verify('둘째 맵 「메리 크리스마스」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', 같음, true);
    });
  });

  await test.case(둘째웨이브, async () => {
    await test.step('둘째 맵 출현기를 읽을 판을 준비한다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3_2') await 판에들어가기(game, { 맵: '메리 크리스마스' });
      await verify('둘째 맵에 들어가 있다', await 지금장면(game), 'BossRoom3_2', { blocker: true });
    });
    await test.step('둘째 맵 출현기 웨이브 값을 읽는다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 카운트다운 = await 출현기값(game, 'PreTime');
      const 길당고기 = await 출현기값(game, 'StartMeatPerLane');
      const 쉬는시간 = (await 쉬는시간표(game)).join(' · ');
      const 줄 = await 웨이브표(game);
      let 같음 = true;
      같음 = (await verify.element('둘째 맵 길 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 길수, 2)) && 같음;
      같음 = (await verify.element('둘째 맵 카운트다운이 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 카운트다운, 30)) && 같음;
      같음 = (await verify.element('둘째 맵 길마다 시작 고기가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 길당고기, 10)) && 같음;
      같음 = (await verify.element('둘째 맵 쉬는 시간이 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 쉬는시간, '30 · 25 · 20 · 20')) && 같음;
      같음 = (await verify.element('둘째 맵 1웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 줄[0], 웨이브글정렬('유령 10'))) && 같음;
      같음 = (await verify.element('둘째 맵 2웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 줄[1], 웨이브글정렬('유령 12 · 빨간 악마 5'))) && 같음;
      같음 = (await verify.element('둘째 맵 3웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 줄[2], 웨이브글정렬('유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2'))) && 같음;
      같음 = (await verify.element('둘째 맵 4웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 줄[3], 웨이브글정렬('유령 17 · 원거리 악마 3 · 빨간 악마 6'))) && 같음;
      같음 = (await verify.element('둘째 맵 5웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 줄[4], 웨이브글정렬('유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4'))) && 같음;
      같음 = (await verify.element('둘째 맵 6웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom3_2', 줄[5], 웨이브글정렬('유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5'))) && 같음;
      await verify('둘째 맵 「메리 크리스마스」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', 같음, true);
    });
  });

  await test.case(셋째악마, async () => {
    await test.step('셋째 맵을 준비한다', async () => {
      const 판 = await 판에들어가기(game, { 맵: '가을 밤의 허수아비' });
      await verify('셋째 맵에 들어가 있다', await 판.열렸나(), true, { blocker: true });
    });
    await test.step('셋째 맵 악마 값을 읽는다', async () => {
      let 같음 = true;
      const B2_Boss = [await 틀읽기(game, 'B2_Boss', 'MaxHP'), await 틀읽기(game, 'B2_Boss', 'MaxSpeed'), await 틀읽기(game, 'B2_Boss', 'AttackTime')];
      같음 = (await verify.element('보스(B2_Boss) 체력은 악마 표와 같다', 'monster:B2_Boss', B2_Boss[0], 2750)) && 같음;
      같음 = (await verify.element('보스(B2_Boss) 빠르기는 악마 표와 같다', 'monster:B2_Boss', B2_Boss[1], 5)) && 같음;
      같음 = (await verify.element('보스(B2_Boss) 공격 간격은 악마 표와 같다', 'monster:B2_Boss', B2_Boss[2], 1)) && 같음;
      const B2_MiddleBoss_Wave4 = [await 틀읽기(game, 'B2_MiddleBoss_Wave4', 'MaxHP'), await 틀읽기(game, 'B2_MiddleBoss_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B2_MiddleBoss_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 중간 보스(B2_MiddleBoss_Wave4) 체력은 악마 표와 같다', 'monster:B2_MiddleBoss_Wave4', B2_MiddleBoss_Wave4[0], 300)) && 같음;
      같음 = (await verify.element('4웨이브 중간 보스(B2_MiddleBoss_Wave4) 빠르기는 악마 표와 같다', 'monster:B2_MiddleBoss_Wave4', B2_MiddleBoss_Wave4[1], 5)) && 같음;
      같음 = (await verify.element('4웨이브 중간 보스(B2_MiddleBoss_Wave4) 공격 간격은 악마 표와 같다', 'monster:B2_MiddleBoss_Wave4', B2_MiddleBoss_Wave4[2], 1)) && 같음;
      const B2_MonsterGhost_Wave1 = [await 틀읽기(game, 'B2_MonsterGhost_Wave1', 'MaxHP'), await 틀읽기(game, 'B2_MonsterGhost_Wave1', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterGhost_Wave1', 'AttackTime')];
      같음 = (await verify.element('1웨이브 유령(B2_MonsterGhost_Wave1) 체력은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave1', B2_MonsterGhost_Wave1[0], 30)) && 같음;
      같음 = (await verify.element('1웨이브 유령(B2_MonsterGhost_Wave1) 빠르기는 악마 표와 같다', 'monster:B2_MonsterGhost_Wave1', B2_MonsterGhost_Wave1[1], 3)) && 같음;
      같음 = (await verify.element('1웨이브 유령(B2_MonsterGhost_Wave1) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave1', B2_MonsterGhost_Wave1[2], 2)) && 같음;
      const B2_MonsterGhost_Wave2 = [await 틀읽기(game, 'B2_MonsterGhost_Wave2', 'MaxHP'), await 틀읽기(game, 'B2_MonsterGhost_Wave2', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterGhost_Wave2', 'AttackTime')];
      같음 = (await verify.element('2웨이브 유령(B2_MonsterGhost_Wave2) 체력은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave2', B2_MonsterGhost_Wave2[0], 42)) && 같음;
      같음 = (await verify.element('2웨이브 유령(B2_MonsterGhost_Wave2) 빠르기는 악마 표와 같다', 'monster:B2_MonsterGhost_Wave2', B2_MonsterGhost_Wave2[1], 4)) && 같음;
      같음 = (await verify.element('2웨이브 유령(B2_MonsterGhost_Wave2) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave2', B2_MonsterGhost_Wave2[2], 2)) && 같음;
      const B2_MonsterGhost_Wave3 = [await 틀읽기(game, 'B2_MonsterGhost_Wave3', 'MaxHP'), await 틀읽기(game, 'B2_MonsterGhost_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterGhost_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 유령(B2_MonsterGhost_Wave3) 체력은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave3', B2_MonsterGhost_Wave3[0], 59)) && 같음;
      같음 = (await verify.element('3웨이브 유령(B2_MonsterGhost_Wave3) 빠르기는 악마 표와 같다', 'monster:B2_MonsterGhost_Wave3', B2_MonsterGhost_Wave3[1], 4)) && 같음;
      같음 = (await verify.element('3웨이브 유령(B2_MonsterGhost_Wave3) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave3', B2_MonsterGhost_Wave3[2], 2)) && 같음;
      const B2_MonsterGhost_Wave4 = [await 틀읽기(game, 'B2_MonsterGhost_Wave4', 'MaxHP'), await 틀읽기(game, 'B2_MonsterGhost_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterGhost_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 유령(B2_MonsterGhost_Wave4) 체력은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave4', B2_MonsterGhost_Wave4[0], 83)) && 같음;
      같음 = (await verify.element('4웨이브 유령(B2_MonsterGhost_Wave4) 빠르기는 악마 표와 같다', 'monster:B2_MonsterGhost_Wave4', B2_MonsterGhost_Wave4[1], 5)) && 같음;
      같음 = (await verify.element('4웨이브 유령(B2_MonsterGhost_Wave4) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave4', B2_MonsterGhost_Wave4[2], 2)) && 같음;
      const B2_MonsterGhost_Wave5 = [await 틀읽기(game, 'B2_MonsterGhost_Wave5', 'MaxHP'), await 틀읽기(game, 'B2_MonsterGhost_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterGhost_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 유령(B2_MonsterGhost_Wave5) 체력은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave5', B2_MonsterGhost_Wave5[0], 116)) && 같음;
      같음 = (await verify.element('5웨이브 유령(B2_MonsterGhost_Wave5) 빠르기는 악마 표와 같다', 'monster:B2_MonsterGhost_Wave5', B2_MonsterGhost_Wave5[1], 5)) && 같음;
      같음 = (await verify.element('5웨이브 유령(B2_MonsterGhost_Wave5) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave5', B2_MonsterGhost_Wave5[2], 2)) && 같음;
      const B2_MonsterGhost_Wave6 = [await 틀읽기(game, 'B2_MonsterGhost_Wave6', 'MaxHP'), await 틀읽기(game, 'B2_MonsterGhost_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterGhost_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 유령(B2_MonsterGhost_Wave6) 체력은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave6', B2_MonsterGhost_Wave6[0], 116)) && 같음;
      같음 = (await verify.element('6웨이브 유령(B2_MonsterGhost_Wave6) 빠르기는 악마 표와 같다', 'monster:B2_MonsterGhost_Wave6', B2_MonsterGhost_Wave6[1], 5)) && 같음;
      같음 = (await verify.element('6웨이브 유령(B2_MonsterGhost_Wave6) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterGhost_Wave6', B2_MonsterGhost_Wave6[2], 2)) && 같음;
      const B2_MonsterRangeDevil_Wave3 = [await 틀읽기(game, 'B2_MonsterRangeDevil_Wave3', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 원거리 악마(B2_MonsterRangeDevil_Wave3) 체력은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave3', B2_MonsterRangeDevil_Wave3[0], 70)) && 같음;
      같음 = (await verify.element('3웨이브 원거리 악마(B2_MonsterRangeDevil_Wave3) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave3', B2_MonsterRangeDevil_Wave3[1], 3)) && 같음;
      같음 = (await verify.element('3웨이브 원거리 악마(B2_MonsterRangeDevil_Wave3) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave3', B2_MonsterRangeDevil_Wave3[2], 2)) && 같음;
      const B2_MonsterRangeDevil_Wave4 = [await 틀읽기(game, 'B2_MonsterRangeDevil_Wave4', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 원거리 악마(B2_MonsterRangeDevil_Wave4) 체력은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave4', B2_MonsterRangeDevil_Wave4[0], 98)) && 같음;
      같음 = (await verify.element('4웨이브 원거리 악마(B2_MonsterRangeDevil_Wave4) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave4', B2_MonsterRangeDevil_Wave4[1], 4)) && 같음;
      같음 = (await verify.element('4웨이브 원거리 악마(B2_MonsterRangeDevil_Wave4) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave4', B2_MonsterRangeDevil_Wave4[2], 2)) && 같음;
      const B2_MonsterRangeDevil_Wave5 = [await 틀읽기(game, 'B2_MonsterRangeDevil_Wave5', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 원거리 악마(B2_MonsterRangeDevil_Wave5) 체력은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave5', B2_MonsterRangeDevil_Wave5[0], 137)) && 같음;
      같음 = (await verify.element('5웨이브 원거리 악마(B2_MonsterRangeDevil_Wave5) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave5', B2_MonsterRangeDevil_Wave5[1], 4)) && 같음;
      같음 = (await verify.element('5웨이브 원거리 악마(B2_MonsterRangeDevil_Wave5) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave5', B2_MonsterRangeDevil_Wave5[2], 2)) && 같음;
      const B2_MonsterRangeDevil_Wave6 = [await 틀읽기(game, 'B2_MonsterRangeDevil_Wave6', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRangeDevil_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 원거리 악마(B2_MonsterRangeDevil_Wave6) 체력은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave6', B2_MonsterRangeDevil_Wave6[0], 192)) && 같음;
      같음 = (await verify.element('6웨이브 원거리 악마(B2_MonsterRangeDevil_Wave6) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave6', B2_MonsterRangeDevil_Wave6[1], 4)) && 같음;
      같음 = (await verify.element('6웨이브 원거리 악마(B2_MonsterRangeDevil_Wave6) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRangeDevil_Wave6', B2_MonsterRangeDevil_Wave6[2], 2)) && 같음;
      const B2_MonsterRedDevil_Wave2 = [await 틀읽기(game, 'B2_MonsterRedDevil_Wave2', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave2', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave2', 'AttackTime')];
      같음 = (await verify.element('2웨이브 붉은 악마(B2_MonsterRedDevil_Wave2) 체력은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave2', B2_MonsterRedDevil_Wave2[0], 28)) && 같음;
      같음 = (await verify.element('2웨이브 붉은 악마(B2_MonsterRedDevil_Wave2) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave2', B2_MonsterRedDevil_Wave2[1], 6)) && 같음;
      같음 = (await verify.element('2웨이브 붉은 악마(B2_MonsterRedDevil_Wave2) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave2', B2_MonsterRedDevil_Wave2[2], 2)) && 같음;
      const B2_MonsterRedDevil_Wave3 = [await 틀읽기(game, 'B2_MonsterRedDevil_Wave3', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave3', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave3', 'AttackTime')];
      같음 = (await verify.element('3웨이브 붉은 악마(B2_MonsterRedDevil_Wave3) 체력은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave3', B2_MonsterRedDevil_Wave3[0], 39)) && 같음;
      같음 = (await verify.element('3웨이브 붉은 악마(B2_MonsterRedDevil_Wave3) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave3', B2_MonsterRedDevil_Wave3[1], 6)) && 같음;
      같음 = (await verify.element('3웨이브 붉은 악마(B2_MonsterRedDevil_Wave3) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave3', B2_MonsterRedDevil_Wave3[2], 2)) && 같음;
      const B2_MonsterRedDevil_Wave4 = [await 틀읽기(game, 'B2_MonsterRedDevil_Wave4', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave4', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave4', 'AttackTime')];
      같음 = (await verify.element('4웨이브 붉은 악마(B2_MonsterRedDevil_Wave4) 체력은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave4', B2_MonsterRedDevil_Wave4[0], 55)) && 같음;
      같음 = (await verify.element('4웨이브 붉은 악마(B2_MonsterRedDevil_Wave4) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave4', B2_MonsterRedDevil_Wave4[1], 7)) && 같음;
      같음 = (await verify.element('4웨이브 붉은 악마(B2_MonsterRedDevil_Wave4) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave4', B2_MonsterRedDevil_Wave4[2], 2)) && 같음;
      const B2_MonsterRedDevil_Wave5 = [await 틀읽기(game, 'B2_MonsterRedDevil_Wave5', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 붉은 악마(B2_MonsterRedDevil_Wave5) 체력은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave5', B2_MonsterRedDevil_Wave5[0], 77)) && 같음;
      같음 = (await verify.element('5웨이브 붉은 악마(B2_MonsterRedDevil_Wave5) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave5', B2_MonsterRedDevil_Wave5[1], 7)) && 같음;
      같음 = (await verify.element('5웨이브 붉은 악마(B2_MonsterRedDevil_Wave5) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave5', B2_MonsterRedDevil_Wave5[2], 2)) && 같음;
      const B2_MonsterRedDevil_Wave6 = [await 틀읽기(game, 'B2_MonsterRedDevil_Wave6', 'MaxHP'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterRedDevil_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 붉은 악마(B2_MonsterRedDevil_Wave6) 체력은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave6', B2_MonsterRedDevil_Wave6[0], 108)) && 같음;
      같음 = (await verify.element('6웨이브 붉은 악마(B2_MonsterRedDevil_Wave6) 빠르기는 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave6', B2_MonsterRedDevil_Wave6[1], 7)) && 같음;
      같음 = (await verify.element('6웨이브 붉은 악마(B2_MonsterRedDevil_Wave6) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterRedDevil_Wave6', B2_MonsterRedDevil_Wave6[2], 2)) && 같음;
      const B2_MonsterSlime_Wave5 = [await 틀읽기(game, 'B2_MonsterSlime_Wave5', 'MaxHP'), await 틀읽기(game, 'B2_MonsterSlime_Wave5', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterSlime_Wave5', 'AttackTime')];
      같음 = (await verify.element('5웨이브 슬라임(B2_MonsterSlime_Wave5) 체력은 악마 표와 같다', 'monster:B2_MonsterSlime_Wave5', B2_MonsterSlime_Wave5[0], 140)) && 같음;
      같음 = (await verify.element('5웨이브 슬라임(B2_MonsterSlime_Wave5) 빠르기는 악마 표와 같다', 'monster:B2_MonsterSlime_Wave5', B2_MonsterSlime_Wave5[1], 4)) && 같음;
      같음 = (await verify.element('5웨이브 슬라임(B2_MonsterSlime_Wave5) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterSlime_Wave5', B2_MonsterSlime_Wave5[2], 2)) && 같음;
      const B2_MonsterSlime_Wave6 = [await 틀읽기(game, 'B2_MonsterSlime_Wave6', 'MaxHP'), await 틀읽기(game, 'B2_MonsterSlime_Wave6', 'MaxSpeed'), await 틀읽기(game, 'B2_MonsterSlime_Wave6', 'AttackTime')];
      같음 = (await verify.element('6웨이브 슬라임(B2_MonsterSlime_Wave6) 체력은 악마 표와 같다', 'monster:B2_MonsterSlime_Wave6', B2_MonsterSlime_Wave6[0], 200)) && 같음;
      같음 = (await verify.element('6웨이브 슬라임(B2_MonsterSlime_Wave6) 빠르기는 악마 표와 같다', 'monster:B2_MonsterSlime_Wave6', B2_MonsterSlime_Wave6[1], 5)) && 같음;
      같음 = (await verify.element('6웨이브 슬라임(B2_MonsterSlime_Wave6) 공격 간격은 악마 표와 같다', 'monster:B2_MonsterSlime_Wave6', B2_MonsterSlime_Wave6[2], 2)) && 같음;
      await verify('셋째 맵 「가을 밤의 허수아비」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', 같음, true);
    });
  });

  await test.case(셋째웨이브, async () => {
    await test.step('셋째 맵 출현기를 읽을 판을 준비한다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom2') await 판에들어가기(game, { 맵: '가을 밤의 허수아비' });
      await verify('셋째 맵에 들어가 있다', await 지금장면(game), 'BossRoom2', { blocker: true });
    });
    await test.step('셋째 맵 출현기 웨이브 값을 읽는다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 카운트다운 = await 출현기값(game, 'PreTime');
      const 길당고기 = await 출현기값(game, 'StartMeatPerLane');
      const 쉬는시간 = (await 쉬는시간표(game)).join(' · ');
      const 줄 = await 웨이브표(game);
      let 같음 = true;
      같음 = (await verify.element('셋째 맵 길 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 길수, 3)) && 같음;
      같음 = (await verify.element('셋째 맵 카운트다운이 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 카운트다운, 40)) && 같음;
      같음 = (await verify.element('셋째 맵 길마다 시작 고기가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 길당고기, 10)) && 같음;
      같음 = (await verify.element('셋째 맵 쉬는 시간이 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 쉬는시간, '30 · 30 · 20 · 20')) && 같음;
      같음 = (await verify.element('셋째 맵 1웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 줄[0], 웨이브글정렬('유령 10'))) && 같음;
      같음 = (await verify.element('셋째 맵 2웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 줄[1], 웨이브글정렬('유령 12 · 빨간 악마 5'))) && 같음;
      같음 = (await verify.element('셋째 맵 3웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 줄[2], 웨이브글정렬('유령 15 · 원거리 악마 3 · 빨간 악마 5 · 큰 유령 2'))) && 같음;
      같음 = (await verify.element('셋째 맵 4웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 줄[3], 웨이브글정렬('유령 17 · 원거리 악마 3 · 빨간 악마 6'))) && 같음;
      같음 = (await verify.element('셋째 맵 5웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 줄[4], 웨이브글정렬('유령 20 · 원거리 악마 5 · 슬라임 2 · 빨간 악마 4'))) && 같음;
      같음 = (await verify.element('셋째 맵 6웨이브 길마다 나오는 악마가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2', 줄[5], 웨이브글정렬('유령 20 · 원거리 악마 8 · 슬라임 4 · 빨간 악마 5'))) && 같음;
      await verify('셋째 맵 「가을 밤의 허수아비」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', 같음, true);
    });
  });

  await test.case(셋째시작고기, async ({ expected }) => {
    await test.step('셋째 맵 시작 고기와 악마 길 수를 읽는다', async () => {
      const 길수 = await 출현기값(game, 'LaneCount');
      const 시작고기 = await 시작고기읽기(game);
      await verify('셋째 맵에 들어가면 판을 시작한 직후 고기는 그 맵의 악마 길 수 × 10 이다', 시작고기, 길수 * expected.길당고기);
    });
  });
});
