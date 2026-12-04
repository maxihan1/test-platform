import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  기다리기,
  받침대안내가뜰때까지,
  불꽃에서멀리가기,
  불꽃체력막대가비율과같나,
  불꽃체력이아래로갈때까지,
  불꽃이사라질때까지,
  불꽃이있나,
  불꽃처치까지살려두기,
  불꽃체력이0이될때까지,
  불꽃체력읽기,
  불꽃심기,
  첫피해숫자,
} from './helpers/stage-flow.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 고른캐릭터데이터 } from './helpers/table.helper.js';
import { 결과창 } from './pages/ending.page.js';
import { 판화면 } from './pages/stage-hud.page.js';
import { 무적켜기, 무적끄기 } from './helpers/game-call.helper.js';

const 불꽃체력 = defineCase({
  tcId: 'CAT-FN-PLANT-011',
  name: '소심한 눈사람 판 웨이브 전 6초 대기 시 불 꽃 체력이 5 로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전 · 레벨 1 불 꽃 1개'],
  params: null,
  expected: null,
});

const 체력막대 = defineCase({
  tcId: 'CAT-FN-PLANT-020',
  name: '소심한 눈사람 판 불 꽃 머리 위 막대 진입 시 초록 막대 채움이 불 꽃 체력 비율과 같게 표시된다',
  platforms: ['windows'],
  precondition: ['레벨 1 불 꽃 체력 5 보다 낮은 상태'],
  params: null,
  expected: null,
});

const 루미멀리 = defineCase({
  tcId: 'CAT-FN-CHAR-013',
  name: '루미가 멀리 있는 채 불 꽃 첫 공격까지 대기 시 첫 피해 숫자가 30 으로 표시된다',
  platforms: ['windows'],
  precondition: ['루미 · 불 꽃과 12칸 이상 떨어진 상태'],
  params: null,
  expected: null,
});

const 불꽃사라짐 = defineCase({
  tcId: 'CAT-FN-PLANT-012',
  name: '레벨 1 불 꽃 웨이브 중 불 꽃 체력 0 까지 대기 시 불 꽃이 10초 안에 사라진다',
  platforms: ['windows'],
  precondition: ['레벨 1 불 꽃 웨이브 중'],
  params: null,
  expected: null,
});

const 식물처치 = defineCase({
  tcId: 'CAT-FN-PLANT-016',
  name: '불 꽃 1개 판 결과 창 진입 시 식물 처치가 10 이상으로 표시된다',
  platforms: ['windows'],
  precondition: ['레벨 1 불 꽃 1개만 심고 처치 10 이상으로 진 판'],
  params: null,
  expected: null,
});

const 총점열 = defineCase({
  tcId: 'CAT-FN-STAGE-004',
  name: '처치 10 이상 판 결과 창 진입 시 총점이 10 이상으로 표시된다',
  platforms: ['windows'],
  precondition: ['처치 10 이상으로 끝난 판 결과 창'],
  params: null,
  expected: null,
});

const 총점합 = defineCase({
  tcId: 'CAT-FN-MULTI-003',
  name: '식물 처치가 있는 판 결과 창 진입 시 총점이 직접 처치와 식물 처치를 더한 값으로 표시된다',
  platforms: ['windows'],
  precondition: ['식물 처치 1 이상으로 끝난 판 결과 창'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-010',
  name: '소심한 눈사람에서 루미가 불 꽃 하나를 심고 멀리 떨어져 진 판의 결과 창 점수를 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [불꽃체력, 체력막대, 루미멀리, 불꽃사라짐, 식물처치, 총점열, 총점합],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
  });

  await test.step('레벨 1 불 꽃 1개 심기', async () => {
    await 무적켜기(game);
    await 불꽃심기(game);
  });

  await test.case(불꽃체력, async () => {
    await test.step('웨이브 전 6초 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 0/6 이 표시된다', await 판.웨이브글(), '0/6', { blocker: true });
      await verify('레벨 1 불 꽃이 노출된다', await 불꽃이있나(game), true, { blocker: true });
      let 체력 = await 불꽃체력읽기(game);
      const 끝 = Date.now() + 6_000;
      while (Date.now() < 끝 && (await 판.웨이브글()) === '0/6') {
        체력 = await 불꽃체력읽기(game);
        await 기다리기(0.5);
      }
      await verify('불 꽃 체력이 5 로 표시된다', 체력, 5);
    });
    await test.step('웨이브 1 시작 후 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 1 이 시작된다', await 판.웨이브가바뀔때까지('0/6', 40), true, { blocker: true });
      await 기다리기(3);
      await verify('불 꽃 체력이 5 보다 낮게 표시된다', (await 불꽃체력읽기(game)) < 5, true);
    });
  });

  await test.case(체력막대, async () => {
    await test.step('불 꽃 머리 위 막대 진입', async () => {
      await verify('레벨 1 불 꽃 체력이 5 보다 낮은 상태다', await 불꽃체력이아래로갈때까지(game, 5, 60), true, { blocker: true });
      await verify('초록 막대 채움이 불 꽃 체력 비율과 같게 표시된다', await 불꽃체력막대가비율과같나(game), true);
    });
  });

  await test.case(루미멀리, async () => {
    let 떨어짐 = 0;
    await test.step('루미 불 꽃에서 멀리 이동', async () => {
      떨어짐 = await 불꽃에서멀리가기(game);
    });
    await test.step('루미가 멀리 있는 채 불 꽃 첫 공격까지 대기', async () => {
      await verify('캐릭터가 루미로 표시된다', await 고른캐릭터데이터(game), 'LumiData', { blocker: true });
      await verify('루미와 불 꽃 사이 거리가 12 이상으로 표시된다', 떨어짐 >= 12, true, { blocker: true });
      await verify('첫 피해 숫자가 30 으로 표시된다', await 첫피해숫자(game, 80), '30');
    });
  });

  await test.case(불꽃사라짐, async () => {
    await test.step('처치 10 이상까지 불 꽃 치료하며 대기', async () => {
      await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [100]);
      await 불꽃처치까지살려두기(game, 10);
    });
    await test.step('불 꽃 체력 0 까지 대기', async () => {
      await verify('레벨 1 불 꽃이 노출된다', await 불꽃이있나(game), true, { blocker: true });
      await 불꽃체력이0이될때까지(game, 200);
      await verify('불 꽃이 10초 안에 사라진다', await 불꽃이사라질때까지(game, 10), true);
    });
  });

  await test.case(식물처치, async () => {
    await test.step('판 끝 받침대 화면 대기', async () => {
      await 무적끄기(game);
      const 판 = await 판화면.지금(game);
      await 판.판이끝날때까지(180);
      await 받침대안내가뜰때까지(game, 30);
    });
    await test.step('불 꽃 1개 판 결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('판 끝 결과 창이 표시된다', await 결과.결과창열기(15), true, { blocker: true });
      await verify('식물 처치가 10 이상으로 표시된다', Number(await 결과.내줄값('식물 처치')) >= 10, true);
    });
  });

  await test.case(총점열, async () => {
    await test.step('처치 10 이상 판 결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('판 끝 결과 창이 표시된다', await 결과.제목이뜰때까지(5), true, { blocker: true });
      const 처치수 = Number(await 결과.내줄값('직접 처치')) + Number(await 결과.내줄값('식물 처치'));
      await verify('직접 처치와 식물 처치를 더한 처치 수가 10 이상으로 표시된다', 처치수 >= 10, true, { blocker: true });
      await verify('총점이 10 이상으로 표시된다', Number(await 결과.내줄값('총점')) >= 10, true);
    });
  });

  await test.case(총점합, async () => {
    await test.step('식물 처치가 있는 판 결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('식물 처치가 1 이상으로 표시된다', Number(await 결과.내줄값('식물 처치')) >= 1, true, { blocker: true });
      const 직접 = Number(await 결과.내줄값('직접 처치'));
      const 식물 = Number(await 결과.내줄값('식물 처치'));
      await verify('총점이 직접 처치와 식물 처치를 더한 값으로 표시된다', Number(await 결과.내줄값('총점')), 직접 + 식물);
    });
  });
});
