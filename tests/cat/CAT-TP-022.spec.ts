import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  같은터짐에줄어든수,
  다음공격으로느려진모양,
  느린것과안느린것이섞일때까지,
  사거리안에악마가모일때까지,
  여럿앞에서새로느려진수,
  식물키우기,
  새판에심기,
  악마모이면심기,
  식물살려두기,
  종류식물,
  종류식물레벨,
} from './helpers/combat.helper.js';
import { 읽을길없음 } from './helpers/held.helper.js';
import { 무적켜기 } from './helpers/game-call.helper.js';

const 씨앗폭발 = defineCase({
  tcId: 'CAT-FN-PLANT-031',
  name: '소심한 눈사람 판 폭탄 씨앗 터짐까지 대기 시 주변 악마 모두 체력이 줄어든다',
  platforms: ['windows'],
  precondition: ['불 꽃 폭탄 씨앗 터지는 자리 주변 악마 2마리 이상'],
  params: null,
  expected: null,
});

const 느려짐여럿 = defineCase({
  tcId: 'CAT-FN-PLANT-033',
  name: '소심한 눈사람 판 눈 버섯 공격까지 대기 시 악마 여럿이 느려진다',
  platforms: ['windows'],
  precondition: ['눈 버섯 사거리 안 악마 2마리 이상'],
  params: null,
  expected: null,
});

const 안느린것먼저 = defineCase({
  tcId: 'CAT-FN-PLANT-034',
  name: '소심한 눈사람 판 눈 버섯 다음 공격까지 대기 시 안 느려진 악마가 먼저 느려진다',
  platforms: ['windows'],
  precondition: ['눈 버섯 사거리 안 느려진 악마 · 안 느려진 악마'],
  params: null,
  expected: null,
});

const 레벨느림 = defineCase({
  tcId: 'CAT-FN-PLANT-035',
  name: '소심한 눈사람 판 레벨마다 눈 버섯 공격까지 대기 시 레벨 2 가 레벨 1 보다 많은 악마를 더 느리게 만든다',
  platforms: ['windows'],
  precondition: ['레벨 1 · 레벨 2 눈 버섯'],
  params: null,
  expected: null,
});

const 씨앗방향 = defineCase({
  tcId: 'CAT-FN-PLANT-030',
  name: '소심한 눈사람 판 불 꽃 공격까지 대기 시 가장 가까운 악마에게 폭탄 씨앗이 날아간다',
  platforms: ['windows'],
  precondition: ['불 꽃 사거리 안 악마'],
  held: '보류 — 씨앗이 나간 순간의 목표와 악마 자리를 한 번에 읽지 못해 가장 가까운 악마였는지 가를 수 없음. 목표 번호는 읽히지만 악마마다 자리를 차례로 읽는 동안 1초 남짓 지나 악마가 1칸 넘게 움직임 (해 본 것: `20261204043548117-씨앗목표살피기.json` · 소심한 눈사람 (14, 35)에 불 꽃을 심고 씨앗이 뜰 때마다 목표 번호와 악마 번호 · 자리를 같이 읽기 2번 — 2번 모두 목표가 둘째로 가까운 악마(거리 차 1.0 · 0.38) · 다른 칸: RedflowerProjectile.m_TargetNetworkObjectId · LastKnownTargetPosition 은 목표만 남기고 다른 악마 자리는 없음 · 행동 뒤 결과: 해당 없음(씨앗 한 발의 목표는 조작으로 변경되지 않음) · 같은 순간 계산: 위 2번 · 다른 장면: 해당 없음(어느 맵에서나 같은 읽기))',
  params: null,
  expected: null,
});

const 폭발범위 = defineCase({
  tcId: 'CAT-FN-PLANT-032',
  name: '소심한 눈사람 판 레벨마다 폭탄 씨앗 터짐까지 대기 시 레벨 2 폭발 범위가 레벨 1 보다 크게 표시된다',
  platforms: ['windows'],
  precondition: ['레벨 1 · 레벨 2 불 꽃'],
  held: '보류 — 씨앗 탄 RedflowerProjectile 과 불 꽃 TypeData 에 터지는 범위 칸이 없고, 같은 배치에서 레벨 1 · 2 로 맞은 악마 거리를 측정하려 했지만 측정하는 동안 불 꽃이 사라져 한 번도 못 잼 (해 본 것: `20261204043756552-터짐범위살피기.json` · 레벨 1 불 꽃 앞에서 100초 동안 씨앗이 터질 때 체력이 준 악마와 터진 자리 거리 측정 1번(불 꽃이 사라져 0건) · `20261204043947736-터짐범위살피기.json` · 같은 측정 1번(불 꽃 없음) · 다른 칸: RedflowerProjectile 칸(Target · Damage · AttackTargetNum · ParentLevel · Source …)과 TypeData 칸(AttackRange · ColRange …)에 터지는 범위 없음 · 행동 뒤 결과: 해당 없음(범위는 터진 결과로만 보임 — 같은 순간 계산으로 해 봄) · 같은 순간 계산: 위 2번 · 다른 장면: 해당 없음(어느 맵에서나 같은 식물))',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-022',
  name: '소심한 눈사람에서 불 꽃과 눈 버섯을 심고 웨이브 동안 악마를 치는 모양을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [씨앗폭발, 느려짐여럿, 안느린것먼저, 레벨느림, 씨앗방향, 폭발범위],
});

const 셋 = ['불 꽃', '눈 버섯', '독뿡이'];

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.case(씨앗폭발, async () => {
    await test.step('불 꽃 심기', async () => {
      await 새판에심기(game, 셋, 'RedFlower', 24, 34);
      await verify('불 꽃이 1개 표시된다', (await 종류식물(game, 'RedFlower')) !== null, true, { blocker: true });
    });
    await test.step('폭탄 씨앗 터짐까지 대기', async () => {
      const 수 = await 사거리안에악마가모일때까지(game, 'RedFlower', 2, 150);
      await verify('불 꽃 사거리 안에 악마가 2마리 이상 표시된다', 수 >= 2, true, { blocker: true });
      await verify('주변 악마 모두 체력이 줄어든다', (await 같은터짐에줄어든수(game, 90)) >= 2, true);
    });
  });

  await test.case(느려짐여럿, async () => {
    await test.step('눈 버섯 심기', async () => {
      await 새판에심기(game, 셋, 'Mushroom', 12, 41);
      await verify('눈 버섯이 1개 표시된다', (await 종류식물(game, 'Mushroom')) !== null, true, { blocker: true });
    });
    await test.step('눈 버섯 사거리 안 악마 대기', async () => {
      const 수 = await 사거리안에악마가모일때까지(game, 'Mushroom', 2, 60);
      await verify('눈 버섯 사거리 안에 악마가 2마리 이상 표시된다', 수 >= 2, true, { blocker: true });
    });
    await test.step('눈 버섯 공격까지 대기', async () => {
      const 느림 = await 여럿앞에서새로느려진수(game, 'Mushroom', 2, 60);
      await verify('눈 버섯 공격 직전 사거리 안에 안 느려진 악마가 2마리 이상 표시된다', 느림.안느린앞 >= 2, true, { blocker: true });
      await verify('악마 여럿이 느려진다', 느림.새로느려짐 >= 2, true);
    });
  });

  await test.case(안느린것먼저, async () => {
    let 앞: Awaited<ReturnType<typeof 느린것과안느린것이섞일때까지>> = [];
    await test.step('눈 버섯 사거리 안 악마 상태 대기', async () => {
      await 새판에심기(game, 셋, 'Mushroom', 12, 41);
      앞 = await 느린것과안느린것이섞일때까지(game, 'Mushroom', 60);
      await verify('눈 버섯 사거리 안에 느려진 악마와 안 느려진 악마가 표시된다', 앞.some((m) => m.느려짐) && 앞.some((m) => !m.느려짐), true, { blocker: true });
    });
    await test.step('눈 버섯 다음 공격까지 대기', async () => {
      const 모양 = await 다음공격으로느려진모양(game, 'Mushroom', 앞, 20);
      await verify('안 느려진 악마가 먼저 느려진다', 모양.새로느려짐 >= 1 && !(모양.더느려짐 >= 1 && 모양.안느린채 >= 1), true);
    });
  });

  await test.case(레벨느림, async () => {
    let 하나 = { 수: 0, 단계: 0 };
    let 둘 = { 수: 0, 단계: 0 };
    const 재기 = async (): Promise<{ 수: number; 단계: number }> => {
      const 본 = await 여럿앞에서새로느려진수(game, 'Mushroom', 4, 90);
      return { 수: 본.새로느려짐, 단계: 본.단계 };
    };
    await test.step('레벨 1 눈 버섯 확인 대기', async () => {
      await 악마모이면심기(game, 셋, 'Mushroom', 12, 41, { 기준: [12, 41], 반경: 7, 수: 5 });
      const 레벨 = await 종류식물레벨(game, 'Mushroom');
      하나 = await 재기();
      await 악마모이면심기(game, 셋, 'Mushroom', 12, 41, { 기준: [12, 41], 반경: 7, 수: 5 }, 2);
      둘 = await 재기();
      await verify('눈 버섯이 레벨 1 로 표시된다', 레벨 === 1, true, { blocker: true });
    });
    await test.step('레벨마다 눈 버섯 공격까지 대기', async () => {
      const 수 = await verify('레벨 2 가 레벨 1 보다 많은 악마를 느리게 만든다', 둘.수 > 하나.수, true);
      const 단계 = await verify('레벨 2 가 레벨 1 보다 악마를 더 느리게 만든다', 둘.단계 > 하나.단계, true);
      await verify('레벨 2 가 레벨 1 보다 많은 악마를 더 느리게 만든다', 수 && 단계, true);
    });
  });

  await test.case(씨앗방향, async () => {
    await test.step('불 꽃 공격까지 대기', async () => {
      await 무적켜기(game);
      await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [200]);
      await 식물살려두기(game, 'RedFlower');
      const 수 = await 사거리안에악마가모일때까지(game, 'RedFlower', 1, 60);
      await verify('불 꽃 사거리 안에 악마가 1마리 이상 표시된다', 수 >= 1, true, { blocker: true });
      await verify('가장 가까운 악마에게 폭탄 씨앗이 날아간다', await 읽을길없음(game, '불 꽃 폭탄 씨앗이 날아가는 악마'), true);
    });
  });

  await test.case(폭발범위, async () => {
    await test.step('레벨마다 폭탄 씨앗 터짐까지 대기', async () => {
      await 식물살려두기(game, 'RedFlower');
      await verify('불 꽃이 레벨 1 로 표시된다', (await 종류식물레벨(game, 'RedFlower')) === 1, true, { blocker: true });
      await 식물키우기(game, 'RedFlower', 2);
      await verify('레벨 2 폭발 범위가 레벨 1 보다 크게 표시된다', await 읽을길없음(game, '불 꽃 폭탄 씨앗 폭발 범위'), true);
    });
  });
});
