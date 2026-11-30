import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기본식물, 캐릭터선택으로 } from './helpers/flow.helper.js';
import { 다시판에들어가기, 웨이브시작때 } from './helpers/case-stage.helper.js';
import { 맵선택창 } from './pages/map-select.page.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 첫맵들어가기 = defineCase({
  tcId: 'CGP-FN-654',
  name: '맵 선택에서 첫 맵 「소심한 눈사람」을 고르고 Enter 를 치면 스테이지가 열린다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['식물 칸 셋이 차 있고 「맵 선택」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 시작문구 = defineCase({
  tcId: 'CGP-FN-724',
  name: '스테이지가 열리면 「악마들이 쳐들어옵니다. 식물을 심고 악마들을 무찌를 준비를 하세요!」가 보인다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['첫 맵 스테이지가 막 열렸다'],
  params: null,
  expected: z.object({
    문구: z.string().describe('시작 문구').default('악마들이 쳐들어옵니다. 식물을 심고 악마들을 무찌를 준비를 하세요!'),
  }),
});

const 카운트다운알림 = defineCase({
  tcId: 'CGP-FN-792',
  name: '스테이지가 열리면 카운트다운 동안 남은 초가 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 막 열렸다'],
  params: null,
  expected: z.object({
    알림글: z.string().describe('카운트다운 알림 글').default('초 후에 웨이브가 시작됩니다'),
  }),
});

const 화면위표시 = defineCase({
  tcId: 'CGP-FN-653',
  name: '스테이지가 열리면 화면 위에 다음 웨이브까지 남은 시간이 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 처치수표시 = defineCase({
  tcId: 'CGP-FN-760',
  name: '스테이지가 열리면 화면에 처치 수가 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 시작고기 = defineCase({
  tcId: 'CGP-FN-725',
  name: '첫 맵 1P 로 스테이지를 시작하면 고기는 20 이다',
  platforms: ['windows'],
  precondition: ['첫 맵 1P 스테이지가 열려 있다'],
  params: null,
  expected: z.object({
    고기: z.number().describe('시작 고기').default(20),
  }),
});

const 세계수체력 = defineCase({
  tcId: 'CGP-FN-795',
  name: '첫 맵 1P 스테이지가 열리면 세계수 체력은 50 이다',
  platforms: ['windows'],
  precondition: ['첫 맵 1P 스테이지가 열려 있다'],
  elements: ['state:기지 체력 시작'],
  params: null,
  expected: z.object({
    체력: z.number().describe('시작 세계수 체력').default(50),
  }),
});

const 전체웨이브 = defineCase({
  tcId: 'CGP-FN-655',
  name: '첫 맵 「소심한 눈사람」 스테이지를 열면 전체 웨이브는 6 이다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: z.object({
    전체: z.number().describe('전체 웨이브 수').default(6),
  }),
});

const 카운트다운끝 = defineCase({
  tcId: 'CGP-FN-756',
  name: '첫 맵 스테이지가 열린 뒤 15초 카운트다운이 끝나면 1웨이브가 시작된다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 막 열렸다'],
  params: z.object({
    허용오차초: z.number().min(0).max(3).describe('카운트다운 시간을 재는 허용 오차 — 0.5~2 초').default(1),
  }),
  expected: z.object({
    카운트다운초: z.number().describe('카운트다운 시간').default(15),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-007',
  name: '첫 맵 스테이지 — 열린 직후 화면과 카운트다운',
  platforms: ['windows'],
  precondition: [],
  cases: [첫맵들어가기, 시작문구, 카운트다운알림, 화면위표시, 처치수표시, 시작고기, 세계수체력, 전체웨이브, 카운트다운끝],
});

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(첫맵들어가기, async () => {
    await test.step('식물 칸 셋을 채우고 「맵 선택」 창을 연다', async () => {
      const 선택화면 = await 캐릭터선택으로(game);
      await 선택화면.칸셋채우기(기본식물);
      const 맵창 = await 선택화면.준비누르기();
      await verify('「맵 선택」 창이 떠 있다', await 맵창.떴나(10_000), true, { blocker: true });
    });
    await test.step('「맵 선택」에서 「소심한 눈사람」을 고르고 Enter 를 친다', async () => {
      const 열림 = await new 맵선택창(game).들어가기('소심한 눈사람').then(() => true, () => false);
      await verify('맵 선택에서 첫 맵 「소심한 눈사람」을 고르고 Enter 를 치면 스테이지가 열린다', 열림, true);
    });
  });

  await test.case(시작문구, async ({ expected }) => {
    await test.step('스테이지 시작 문구를 확인한다', async () => {
      const 글 = await 판.시작문구뜰때까지(10_000).catch(() => '');
      await verify('스테이지가 열리면 「악마들이 쳐들어옵니다. 식물을 심고 악마들을 무찌를 준비를 하세요!」가 보인다', 글, expected.문구);
    });
  });

  await test.case(카운트다운알림, async ({ expected }) => {
    await test.step('카운트다운 남은 초를 확인한다', async () => {
      const 초 = await 판.카운트다운남은초().catch(() => NaN);
      await verify('스테이지가 열리면 카운트다운 동안 남은 초가 보인다', Number.isFinite(초), true);
    });
    await test.step('카운트다운 알림 글을 확인한다', async () => {
      const 글 = (await 판.카운트다운알림떴나(20_000)) ? await 판.카운트다운알림글() : '';
      await verify('스테이지가 열린 뒤 카운트다운 동안 「초 후에 웨이브가 시작됩니다」 알림이 보인다', 글, expected.알림글);
    });
  });

  await test.case(화면위표시, async () => {
    await test.step('다음 웨이브까지 남은 시간을 확인한다', async () => {
      const 글 = await 판.남은시간글().catch(() => '');
      await verify('스테이지가 열리면 화면 위에 다음 웨이브까지 남은 시간이 보인다', /\d/.test(글), true);
    });
    await test.step('지금 웨이브와 전체 웨이브 글을 확인한다', async () => {
      const 글 = await 판.웨이브글().catch(() => '');
      await verify('스테이지 화면 위에 지금 웨이브 / 전체 웨이브가 보인다', /^\d+\/\d+$/.test(글), true);
    });
    await test.step('남은 악마 수를 확인한다', async () => {
      const 글 = await 판.남은악마글().catch(() => '');
      await verify('스테이지 화면 위에 남은 악마 수가 보인다', /^\d+$/.test(글), true);
    });
  });

  await test.case(처치수표시, async () => {
    await test.step('화면의 처치 수를 확인한다', async () => {
      const 수 = await 판.처치수().catch(() => NaN);
      await verify('스테이지가 열리면 화면에 처치 수가 보인다', Number.isFinite(수), true);
    });
  });

  await test.case(시작고기, async ({ expected }) => {
    await test.step('시작 고기를 확인한다', async () => {
      await verify('첫 맵 1P 로 스테이지를 시작하면 고기는 20 이다', await 판.고기(), expected.고기);
    });
  });

  await test.case(세계수체력, async ({ expected }) => {
    await test.step('세계수 체력을 확인한다', async () => {
      await verify('첫 맵 1P 스테이지가 열리면 세계수 체력은 50 이다', await 판.세계수체력(), expected.체력);
    });
  });

  await test.case(전체웨이브, async ({ expected }) => {
    await test.step('전체 웨이브 수를 확인한다', async () => {
      await verify('첫 맵 「소심한 눈사람」 스테이지를 열면 전체 웨이브는 6 이다', (await 판.웨이브()).전체, expected.전체);
    });
  });

  await test.case(카운트다운끝, async ({ params, expected }) => {
    let 열린때 = 0;
    await test.step('첫 맵 스테이지를 다시 연다', async () => {
      await 다시판에들어가기(game);
      열린때 = Date.now();
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('카운트다운이 끝날 때까지 기다린다', async () => {
      const 걸린초 = (((await 웨이브시작때(game, 1, 30)) - 열린때) / 1000);
      const 잰값 = Math.abs(걸린초 - expected.카운트다운초) <= params.허용오차초 ? expected.카운트다운초 : Math.round(걸린초 * 10) / 10;
      await verify('첫 맵 스테이지가 열린 뒤 15초 카운트다운이 끝나면 1웨이브가 시작된다', 잰값, expected.카운트다운초);
    });
  });
});
