import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 길옆고양이관찰, 남은악마글빨강인가, 다시판에들어가기, 세계수피해관찰, 왼쪽길끝자리, 웨이브시작때, 자리로걷기, type 출현기록, 출현관찰, type 피해기록 } from './helpers/case-stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 첫웨이브악마 = defineCase({
  tcId: 'CGP-FN-656',
  name: '첫 맵 1웨이브가 시작되면 남은 악마는 30 이다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: z.object({
    악마수: z.number().describe('1웨이브 남은 악마 수').default(30),
  }),
});

const 출현지점 = defineCase({
  tcId: 'CGP-FN-650',
  name: '1웨이브가 시작되면 악마는 모든 출현 지점에서 한꺼번에 나온다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브가 시작됐다'],
  params: null,
  expected: null,
});

const 출현간격 = defineCase({
  tcId: 'CGP-FN-788',
  name: '첫 맵 1웨이브가 시작되면 악마는 길마다 약 1.5초에 하나씩 차례로 나온다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브가 시작됐다'],
  params: z.object({
    허용오차초: z.number().min(0).max(1).describe('출현 간격의 허용 오차 — 바꿔도 같은 결과가 나오는 범위 0.2~0.5 초').default(0.3),
  }),
  expected: z.object({
    간격초: z.number().describe('길마다 악마가 나오는 간격').default(1.5),
  }),
});

const 남은악마색 = defineCase({
  tcId: 'CGP-FN-652',
  name: '1웨이브 악마가 몰려오면 남은 악마 수가 빨간색으로 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브가 시작됐다'],
  params: null,
  expected: z.object({
    빨강: z.boolean().describe('남은 악마 수가 빨간색인지').default(true),
  }),
});

const 길옆고양이 = defineCase({
  tcId: 'CGP-FN-787',
  name: '고양이가 악마 길 옆에 서 있으면 보통 악마는 고양이를 공격하지 않는다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브가 시작됐다'],
  params: null,
  expected: z.object({
    맞은수: z.number().describe('고양이가 악마에게 맞은 횟수').default(0),
  }),
});

const 세계수공격 = defineCase({
  tcId: 'CGP-FN-647',
  name: '악마가 세계수에 닿으면 세계수를 계속해서 공격한다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브 악마가 세계수로 오고 있다'],
  params: null,
  expected: null,
});

const 세계수피해 = defineCase({
  tcId: 'CGP-FN-793',
  name: '악마가 세계수 앞에 서면 하나마다 공격 간격마다 세계수 체력을 약 1 깎는다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브 악마가 세계수 앞에 서 있다'],
  params: z.object({
    허용오차: z.number().min(0).max(1).describe('한 번에 깎는 체력의 허용 오차 — 바꿔도 같은 결과가 나오는 범위 0.1~0.4').default(0.2),
  }),
  expected: z.object({
    깎는체력: z.number().describe('악마 하나가 공격 간격마다 깎는 세계수 체력').default(1),
  }),
});

const 웨이브안넘어감 = defineCase({
  tcId: 'CGP-FN-649',
  name: '1웨이브 악마가 남아 있으면 다음 웨이브로 넘어가지 않는다',
  platforms: ['windows'],
  precondition: ['첫 맵 1웨이브 악마가 남아 있다'],
  techniques: ['결정 테이블'],
  params: null,
  expected: z.object({
    웨이브: z.number().describe('악마가 남았을 때 지금 웨이브').default(1),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-008',
  name: '첫 맵 1웨이브 — 악마가 나와 세계수까지',
  platforms: ['windows'],
  precondition: [],
  cases: [첫웨이브악마, 출현지점, 출현간격, 남은악마색, 길옆고양이, 세계수공격, 세계수피해, 웨이브안넘어감],
});

const 가까운수 = (값: number, 기대: number, 허용: number): number => (Math.abs(값 - 기대) <= 허용 ? 기대 : Math.round(값 * 100) / 100);

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);
  let 출현: 출현기록 | undefined;
  let 피해: 피해기록 | undefined;

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(첫웨이브악마, async ({ expected }) => {
    await test.step('첫 맵 스테이지를 연다', async () => {
      await 다시판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('고양이를 길 끝 옆에 세울 준비를 한다', async () => {
      await 자리로걷기(game, [[10, 33], 왼쪽길끝자리]);
    });
    await test.step('1웨이브가 시작될 때 남은 악마 수를 확인한다', async () => {
      await 웨이브시작때(game, 1, 30);
      출현 = await 출현관찰(game, 30);
      await verify('첫 맵 1웨이브가 시작되면 남은 악마는 30 이다', 출현.최대남은, expected.악마수);
    });
  });

  await test.case(출현지점, async () => {
    if (출현 === undefined) throw new Error('앞 케이스가 악마 출현을 관찰하지 못했습니다');
    await test.step('악마가 나오는 자리를 확인한다', async () => {
      await verify('1웨이브가 시작되면 악마는 모든 출현 지점에서 한꺼번에 나온다', 출현?.처음지점수, 출현?.길수);
    });
    await test.step('악마가 걷는 길을 확인한다', async () => {
      const 벗어남 = 출현 !== undefined && 출현.추적수 >= 8 ? 출현.벗어남 : -1;
      await verify('1웨이브 악마는 나온 자리의 자기 길만 따라온다', 벗어남, 0);
    });
  });

  await test.case(출현간격, async ({ params, expected }) => {
    await test.step('길마다 악마가 나오는 간격을 잰다', async () => {
      const 간격 = 출현?.간격초 ?? NaN;
      await verify('첫 맵 1웨이브가 시작되면 악마는 길마다 약 1.5초에 하나씩 차례로 나온다', 가까운수(간격, expected.간격초, params.허용오차초), expected.간격초);
    });
  });

  await test.case(남은악마색, async ({ expected }) => {
    await test.step('악마가 몰려오는 동안 남은 악마 수 색을 확인한다', async () => {
      await verify('1웨이브 악마가 몰려오면 남은 악마 수가 빨간색으로 보인다', await 남은악마글빨강인가(game), expected.빨강);
    });
  });

  await test.case(길옆고양이, async ({ expected }) => {
    await test.step('고양이를 악마 길 옆에 세워 둔다', async () => {
      const 잰것 = await 길옆고양이관찰(game, 왼쪽길끝자리, 30, 3);
      const 맞은수 = 잰것.곁초 >= 1.5 ? 잰것.맞은수 : NaN;
      await verify('고양이가 악마 길 옆에 서 있으면 보통 악마는 고양이를 공격하지 않는다', 맞은수, expected.맞은수);
    });
  });

  await test.case(세계수공격, async () => {
    await test.step('악마가 세계수에 닿을 때까지 기다린다', async () => {
      피해 = await 세계수피해관찰(game, 25, 6);
      await verify('악마가 세계수에 닿으면 세계수를 계속해서 공격한다', 피해.낙폭횟수 >= 2, true);
    });
  });

  await test.case(세계수피해, async ({ params, expected }) => {
    await test.step('세계수 앞 악마 수와 세계수 체력을 잰다', async () => {
      const 하나당 = 피해 !== undefined && 피해.악마초 > 0 && 피해.공격간격 > 0 ? 피해.총낙폭 / (피해.악마초 / 피해.공격간격) : NaN;
      await verify('악마가 세계수 앞에 서면 하나마다 공격 간격마다 세계수 체력을 약 1 깎는다', 가까운수(하나당, expected.깎는체력, params.허용오차), expected.깎는체력);
    });
  });

  await test.case(웨이브안넘어감, async ({ expected }) => {
    await test.step('1웨이브 악마가 남은 채 시간을 보낸다', async () => {
      await 웨이브시작때(game, 2, 8);
      const 지금 = (await 판.웨이브().catch(() => ({ 지금: NaN, 전체: NaN }))).지금;
      await verify('1웨이브 악마가 남아 있으면 다음 웨이브로 넘어가지 않는다', 지금, expected.웨이브);
    });
  });
});
