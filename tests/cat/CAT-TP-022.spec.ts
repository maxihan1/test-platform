import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  같은터짐에줄어든수,
  다음공격으로느려진모양,
  느린것과안느린것이섞일때까지,
  사거리안에악마가모일때까지,
  여럿앞에서새로느려진수,
  새판에심기,
  악마모이면심기,
  종류식물,
  종류식물레벨,
} from './helpers/combat.helper.js';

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

export const procedure = defineProcedure({
  procId: 'CAT-TP-022',
  name: '소심한 눈사람에서 불 꽃과 눈 버섯을 심고 웨이브 동안 악마를 치는 모양을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [씨앗폭발, 느려짐여럿, 안느린것먼저, 레벨느림],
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
});
