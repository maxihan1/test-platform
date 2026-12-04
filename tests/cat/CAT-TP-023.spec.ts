import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  독지속피해,
  사거리안에악마가모일때까지,
  식물옆으로가기,
  식물키우기,
  새판에심기,
  악마모이면심기,
  식물능력치,
  식물살려두기,
  종류식물,
  종류식물레벨,
  첫피해보기,
  회수로늘어난고기,
} from './helpers/combat.helper.js';
import { 읽을길없음 } from './helpers/held.helper.js';
import { 미리보기, 카드닫기 } from './helpers/plant.helper.js';
import { 무적켜기 } from './helpers/game-call.helper.js';

const 독지속 = defineCase({
  tcId: 'CAT-FN-PLANT-037',
  name: '소심한 눈사람 판 독 지속 시간 동안 대기 시 악마 체력이 여러 번 줄어든다',
  platforms: ['windows'],
  precondition: ['독뿡이 독에 맞은 악마'],
  params: null,
  expected: null,
});

const 독레벨 = defineCase({
  tcId: 'CAT-FN-PLANT-038',
  name: '소심한 눈사람 판 레벨마다 독뿡이 공격까지 대기 시 레벨 2 가 레벨 1 보다 많은 독을 준다',
  platforms: ['windows'],
  precondition: ['레벨 1 · 레벨 2 독뿡이'],
  params: null,
  expected: null,
});

const 별똥별반대편 = defineCase({
  tcId: 'CAT-FN-PLANT-039',
  name: '소심한 눈사람 판 아기별꽃 공격까지 대기 시 맵 반대편 악마에게 별똥별이 떨어진다',
  platforms: ['windows'],
  precondition: ['아기별꽃 1개 · 맵 반대편 악마'],
  params: null,
  expected: null,
});

const 별똥별가까운 = defineCase({
  tcId: 'CAT-FN-PLANT-040',
  name: '소심한 눈사람 판 아기별꽃 공격 뒤 맞은 악마의 세계수 거리 순위 읽기 시 세계수와 가장 가까운 악마가 맞는다',
  platforms: ['windows'],
  precondition: ['아기별꽃 1개 · 세계수와 거리가 다른 악마 2마리 이상'],
  params: null,
  expected: null,
});

const 별똥별레벨 = defineCase({
  tcId: 'CAT-FN-PLANT-041',
  name: '소심한 눈사람 판 레벨마다 아기별꽃 공격까지 대기 시 레벨 3 이 레벨 1 보다 많은 악마를 공격한다',
  platforms: ['windows'],
  precondition: ['레벨 1 · 레벨 3 아기별꽃'],
  params: null,
  expected: null,
});

const 독뿡이회수 = defineCase({
  tcId: 'CAT-FN-PLANT-014',
  name: '소심한 눈사람 판 레벨 2 독뿡이에서 F 키 입력 시 고기가 7 늘어난다',
  platforms: ['windows'],
  precondition: ['레벨 2 독뿡이에 닿은 상태 · 심기 카드 닫힘'],
  params: null,
  expected: null,
});

const 독숨결방향 = defineCase({
  tcId: 'CAT-FN-PLANT-036',
  name: '소심한 눈사람 판 독뿡이 공격까지 대기 시 가장 가까운 악마 쪽으로 독 숨결이 나간다',
  platforms: ['windows'],
  precondition: ['독뿡이 사거리 안 악마'],
  held: '보류 — 독 숨결 PoisonBreath 가 스테이지에서 켜진 채 잡히지 않고, 처음 독이 걸린 악마로 보면 독뿡이 사거리(5) 밖 악마에게도 독이 걸려 가장 가까운 악마부터인지 가를 수 없음 (해 본 것: `20261204044138813-독숨결살피기.json` · 소심한 눈사람 (12, 41)에 독뿡이를 심고 0.15초마다 악마 독 시간 MonsterAI.CurPoisonTime 읽기 — 독이 걸린 때 5번 중 처음은 거리 10.7 · 13.1 악마, 나머지 4번도 가장 가까운 악마가 아님 · 다른 칸: PlantAI.PosionBreath 가 가리키는 PoisonBreath 이름 검색(켜진 것 0) · 행동 뒤 결과: 위 독 시간 읽기 · 같은 순간 계산: 독이 걸린 때 악마 자리와 거리를 같이 읽기 · 다른 장면: 해당 없음(어느 맵에서나 같은 식물))',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-023',
  name: '소심한 눈사람에서 독뿡이와 아기별꽃을 심고 웨이브 동안 악마를 치는 모양을 본 뒤 독뿡이를 회수한다',
  platforms: ['windows'],
  precondition: [],
  cases: [독지속, 독레벨, 별똥별반대편, 별똥별가까운, 별똥별레벨, 독뿡이회수, 독숨결방향],
});

const 셋 = ['독뿡이', '아기별꽃', '불 꽃'];

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.case(독지속, async () => {
    await test.step('독뿡이 심기', async () => {
      await 새판에심기(game, 셋, 'Poisoner', 12, 41);
      await verify('독뿡이가 1개 표시된다', (await 종류식물(game, 'Poisoner')) !== null, true, { blocker: true });
    });
    await test.step('독 지속 시간 동안 대기', async () => {
      const 피해 = await 독지속피해(game, 90);
      await verify('독에 맞은 악마가 노출된다', 피해.대상있음, true, { blocker: true });
      await verify('악마 체력이 여러 번 줄어든다', 피해.줄어든횟수 >= 2, true);
    });
  });

  await test.case(독레벨, async () => {
    let 하나 = { 대상있음: false, 줄어든횟수: 0, 줄어든양: 0 };
    let 둘 = { 대상있음: false, 줄어든횟수: 0, 줄어든양: 0 };
    await test.step('레벨 1 독뿡이 확인 대기', async () => {
      await 새판에심기(game, 셋, 'Poisoner', 12, 41);
      const 레벨 = await 종류식물레벨(game, 'Poisoner');
      하나 = await 독지속피해(game, 90);
      await 새판에심기(game, 셋, 'Poisoner', 12, 41, 2);
      둘 = await 독지속피해(game, 90);
      await verify('독뿡이가 레벨 1 로 표시된다', 레벨 === 1, true, { blocker: true });
    });
    await test.step('레벨마다 독뿡이 공격까지 대기', async () => {
      await verify('레벨 2 가 레벨 1 보다 많은 독을 준다', 둘.줄어든양 > 하나.줄어든양, true);
    });
  });

  await test.case(별똥별반대편, async () => {
    await test.step('아기별꽃 심기', async () => {
      await 새판에심기(game, 셋, 'Sniper', 14, 35);
      await verify('아기별꽃이 1개 표시된다', (await 종류식물(game, 'Sniper')) !== null, true, { blocker: true });
    });
    await test.step('아기별꽃 공격까지 대기', async () => {
      const 본 = await 첫피해보기(game, 90);
      await verify('맵 반대편 악마에게 별똥별이 떨어진다', 본.식물과거리 >= 10, true);
    });
  });

  await test.case(별똥별가까운, async () => {
    await test.step('아기별꽃 공격 뒤 맞은 악마의 세계수 거리 순위 읽기', async () => {
      await 악마모이면심기(game, 셋, 'Sniper', 14, 35, { 반경: 8, 수: 1 });
      await verify('아기별꽃이 심겨 있다', (await 종류식물레벨(game, 'Sniper')) >= 1, true, { blocker: true });
      const 본 = await 첫피해보기(game, 90);
      await verify('세계수와 거리가 다른 악마가 2마리 이상 표시된다', 본.악마수 >= 2, true, { blocker: true });
      await verify('세계수와 가장 가까운 악마가 맞는다', 본.세계수순위 === 1, true);
    });
  });

  await test.case(별똥별레벨, async () => {
    let 하나 = 0;
    let 둘 = 0;
    await test.step('레벨 1 아기별꽃 확인 대기', async () => {
      await 새판에심기(game, 셋, 'Sniper', 14, 35);
      const 레벨 = await 종류식물레벨(game, 'Sniper');
      하나 = await 식물능력치(game, 'Sniper', 'TargetNum');
      await 식물키우기(game, 'Sniper', 3);
      둘 = await 식물능력치(game, 'Sniper', 'TargetNum');
      await verify('아기별꽃이 레벨 1 로 표시된다', 레벨 === 1, true, { blocker: true });
    });
    await test.step('레벨마다 아기별꽃 공격까지 대기', async () => {
      await verify('레벨 3 이 레벨 1 보다 많은 악마를 공격한다', 둘 > 하나, true);
    });
  });

  await test.case(독뿡이회수, async () => {
    await test.step('레벨 2 독뿡이 앞으로 가기', async () => {
      await 새판에심기(game, 셋, 'Poisoner', 12, 41, 2);
      await verify('독뿡이가 레벨 2 로 표시된다', (await 종류식물레벨(game, 'Poisoner')) === 2, true, { blocker: true });
      await verify('고양이가 독뿡이에 닿는다', await 식물옆으로가기(game, 'Poisoner'), true, { blocker: true });
      await 카드닫기(game);
      await verify('심기 카드가 닫힌다', (await 미리보기(game)) === null, true, { blocker: true });
    });
    await test.step('레벨 2 독뿡이에서 F 키 입력', async () => {
      await verify('고기가 7 늘어난다', await 회수로늘어난고기(game), 7);
    });
  });

  await test.case(독숨결방향, async () => {
    await test.step('독뿡이 공격까지 대기', async () => {
      await 무적켜기(game);
      await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [200]);
      await 식물살려두기(game, 'Poisoner');
      const 수 = await 사거리안에악마가모일때까지(game, 'Poisoner', 1, 60);
      await verify('독뿡이 사거리 안에 악마가 1마리 이상 표시된다', 수 >= 1, true, { blocker: true });
      await verify('가장 가까운 악마 쪽으로 독 숨결이 나간다', await 읽을길없음(game, '독뿡이 독 숨결이 나가는 악마'), true);
    });
  });
});
