import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 다음웨이브시각까지기다리기, 받침대안내가뜰때까지, 남은악마수안정될때까지, 시작뒤까지기다리기, 웨이브1시작시각 } from './helpers/stage-flow.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 결과창 } from './pages/ending.page.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 세계수체력 = defineCase({
  tcId: 'CAT-FN-STAGE-010',
  name: '소심한 눈사람 판 웨이브 1 시작 후 25초 대기 시 세계수 체력이 50 으로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 · 식물 없음'],
  params: null,
  expected: null,
});

const 악마수 = defineCase({
  tcId: 'CAT-FN-STAGE-009',
  name: '소심한 눈사람 판 웨이브 1 악마가 다 나올 때까지 대기 시 남은 악마 수가 30 으로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 1 · 처치 0'],
  params: null,
  expected: null,
});

const 웨이브유지 = defineCase({
  tcId: 'CAT-FN-STAGE-007',
  name: '소심한 눈사람 판 악마를 남긴 채 다음 웨이브 시각까지 대기 시 웨이브 표시가 "1/6" 으로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 1 · 남은 악마 1 이상'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 받침대 = defineCase({
  tcId: 'CAT-FN-STAGE-018',
  name: '소심한 눈사람 판 패배 받침대 화면 진입 시 Enter "계속" 안내가 노출된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 패배 받침대 화면'],
  params: null,
  expected: null,
});

const 패배제목 = defineCase({
  tcId: 'CAT-FN-STAGE-002',
  name: '소심한 눈사람 판 세계수 체력 0 까지 대기 시 결과 창 제목이 "패 배"로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 · 아무 조작 없음'],
  params: null,
  expected: null,
});

const 결과칸 = defineCase({
  tcId: 'CAT-FN-STAGE-003',
  name: '판 끝 결과 창 진입 시 [직접 처치] 칸이 노출된다',
  platforms: ['windows'],
  precondition: ['판 끝 결과 창 노출 상태'],
  params: null,
  expected: null,
});

const 총점영 = defineCase({
  tcId: 'CAT-FN-STAGE-005',
  name: '처치 0 판 결과 창 진입 시 총점이 0 으로 표시된다',
  platforms: ['windows'],
  precondition: ['처치 0 으로 끝난 판 결과 창'],
  params: null,
  expected: null,
});

const 식물처치영 = defineCase({
  tcId: 'CAT-FN-PLANT-017',
  name: '식물 없이 진 판 결과 창 진입 시 식물 처치가 0 으로 표시된다',
  platforms: ['windows'],
  precondition: ['식물을 심지 않고 진 판 결과 창'],
  params: null,
  expected: null,
});

const 캐릭터선택이동 = defineCase({
  tcId: 'CAT-FN-STAGE-019',
  name: '결과 창에서 Enter 키 입력 시 [캐릭터 선택] 화면으로 이동한다',
  platforms: ['windows'],
  precondition: ['판 끝 결과 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-009',
  name: '소심한 눈사람에서 아무것도 안 하고 세계수가 무너질 때까지 둔 뒤 결과 창을 넘긴다',
  platforms: ['windows'],
  precondition: [],
  cases: [세계수체력, 악마수, 웨이브유지, 받침대, 패배제목, 결과칸, 총점영, 식물처치영, 캐릭터선택이동],
});

test(procedure, async ({ game }) => {
  let 웨이브시작: number | null = null;

  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
  });

  await test.case(세계수체력, async () => {
    await test.step('웨이브 1 시작 후 25초 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 0/6 이 표시된다', await 판.웨이브글(), '0/6', { blocker: true });
      웨이브시작 = await 웨이브1시작시각(game, 40);
      await verify('웨이브 1 이 시작된다', 웨이브시작 !== null, true, { blocker: true });
      await 시작뒤까지기다리기(웨이브시작 ?? Date.now(), 25);
      await verify('세계수 체력이 50 으로 표시된다', await 판.세계수체력(), 50);
    });
    await test.step('웨이브 1 시작 후 35초 대기', async () => {
      const 판 = await 판화면.지금(game);
      await 시작뒤까지기다리기(웨이브시작 ?? Date.now(), 35);
      await verify('세계수 체력이 50 보다 낮게 표시된다', (await 판.세계수체력()) < 50, true);
    });
  });

  await test.case(악마수, async () => {
    await test.step('웨이브 1 악마가 다 나올 때까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 1/6 이 표시된다', await 판.웨이브글(), '1/6', { blocker: true });
      await verify('처치가 0 으로 표시된다', await 판.처치글(), '0', { blocker: true });
      await verify('남은 악마 수가 30 으로 표시된다', await 남은악마수안정될때까지(game, 3, 60), '30');
    });
  });

  await test.case(웨이브유지, async () => {
    await test.step('악마를 남긴 채 다음 웨이브 시각까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('남은 악마 수가 0 보다 크게 표시된다', Number(await 판.남은악마글()) > 0, true, { blocker: true });
      await verify('다음 웨이브 시각이 지난다', await 다음웨이브시각까지기다리기(game, 3, 120), true, { blocker: true });
      await verify('웨이브 표시가 "1/6" 으로 표시된다', await 판.웨이브글(), '1/6');
    });
  });

  await test.case(받침대, async () => {
    await test.step('세계수가 무너질 때까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await 판.판이끝날때까지(180);
    });
    await test.step('받침대 화면 진입', async () => {
      const 판 = await 판화면.지금(game);
      await verify('판 끝 상태가 표시된다', await 판.판이끝났나(), true, { blocker: true });
      await verify('받침대 화면이 노출된다', await 받침대안내가뜰때까지(game, 30), true, { blocker: true });
      const 결과 = await 결과창.지금(game);
      await verify('Enter "계속" 안내가 노출된다', await 결과.받침대안내글(), 'Enter 계속');
    });
    await test.step('받침대 화면에서 Enter 키 입력', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('결과 창이 노출된다', await 결과.결과창열기(15), true);
    });
  });

  await test.case(패배제목, async () => {
    await test.step('세계수 체력 0 까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('판 끝 상태가 표시된다', await 판.판이끝날때까지(180), true, { blocker: true });
      const 결과 = await 결과창.지금(game);
      await 결과.결과창까지();
      await verify('결과 창 제목이 "패 배"로 표시된다', await 결과.제목글(), '패 배');
    });
  });

  await test.case(결과칸, async () => {
    await test.step('결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('결과 창이 노출된다', await 결과.결과창까지(), true, { blocker: true });
      await verify('[직접 처치] 칸이 노출된다', await 결과.칸머리보이나('직접 처치'), true);
      await verify('[식물 처치] 칸이 노출된다', await 결과.칸머리보이나('식물 처치'), true);
      await verify('[중간 보스] 칸이 노출된다', await 결과.칸머리보이나('중간 보스'), true);
      await verify('[보스] 칸이 노출된다', await 결과.칸머리보이나('보스'), true);
      await verify('[총점] 칸이 노출된다', await 결과.칸머리보이나('총점'), true);
      await verify('[클리어 타임] 칸이 노출된다', await 결과.칸머리보이나('클리어 타임'), true);
      await verify('[내 순위] 칸이 노출된다', await 결과.칸머리보이나('내 순위'), true);
      await verify('[최고 기록] 칸이 노출된다', await 결과.칸머리보이나('최고 기록'), true);
    });
  });

  await test.case(총점영, async () => {
    await test.step('처치 0 판 결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('결과 창이 노출된다', await 결과.결과창까지(), true, { blocker: true });
      await verify('총점이 0 으로 표시된다', await 결과.내줄값('총점'), '0');
    });
  });

  await test.case(식물처치영, async () => {
    await test.step('식물 없이 진 판 결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('결과 창이 노출된다', await 결과.결과창까지(), true, { blocker: true });
      await verify('식물 처치가 0 으로 표시된다', await 결과.내줄값('식물 처치'), '0');
    });
  });

  await test.case(캐릭터선택이동, async () => {
    await test.step('결과 창에서 Enter 키 입력', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('결과 창이 노출된다', await 결과.결과창까지(), true, { blocker: true });
      await verify('[캐릭터 선택] 화면으로 이동한다', await 결과.캐릭터선택으로넘기기(30), true);
    });
  });
});
