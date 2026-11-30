import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기절배율읽기, 다시판에들어가기, 된때, 웨이브시작때, type 폭탄기록, 폭탄으로기절시키기 } from './helpers/case-stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 쿨타임숫자 = defineCase({
  tcId: 'CGP-FN-761',
  name: 'Q 로 폭탄을 던지면 스테이지 화면에 폭탄 쿨타임 숫자가 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 폭탄쿨타임 = defineCase({
  tcId: 'CGP-FN-812',
  name: '폭탄을 던지면 5초 쿨타임이 지나야 다시 던질 수 있다',
  platforms: ['windows'],
  precondition: ['폭탄을 막 던졌다'],
  params: z.object({
    허용오차초: z.number().min(0).max(3).describe('쿨타임을 재는 허용 오차 — 0.5~2 초').default(1),
  }),
  expected: z.object({
    쿨타임초: z.number().describe('폭탄 쿨타임').default(5),
  }),
});

const 폭탄기절 = defineCase({
  tcId: 'CGP-FN-658',
  name: '악마 쪽으로 폭탄을 던지면 맞은 악마가 기절한다',
  platforms: ['windows'],
  precondition: ['1웨이브 악마가 다가오고 있다'],
  params: null,
  expected: null,
});

const 폭탄거리 = defineCase({
  tcId: 'CGP-FN-814',
  name: '고양이 앞 7~9 거리의 악마에게 폭탄을 던지면 그 악마가 기절한다',
  platforms: ['windows'],
  precondition: ['1웨이브 악마가 다가오고 있다'],
  params: null,
  expected: null,
});

const 기절시간 = defineCase({
  tcId: 'CGP-FN-815',
  name: '악마가 폭탄에 기절하면 기절은 약 3초 간다',
  platforms: ['windows'],
  precondition: ['폭탄에 기절한 악마가 있다'],
  params: z.object({
    허용오차초: z.number().min(0).max(3).describe('기절 시간의 허용 오차 — 바꿔도 같은 결과가 나오는 범위 0.3~1 초').default(0.6),
  }),
  expected: z.object({
    기절초: z.number().describe('폭탄 기절 시간').default(3),
  }),
});

const 폭탄피해없음 = defineCase({
  tcId: 'CGP-FN-816',
  name: '폭탄이 악마에 맞으면 악마 체력이 줄지 않는다',
  platforms: ['windows'],
  precondition: ['1웨이브 악마가 다가오고 있다'],
  params: null,
  expected: z.object({
    줄어든체력: z.number().describe('폭탄에 맞은 악마의 줄어든 체력').default(0),
  }),
});

const 기절추가피해 = defineCase({
  tcId: 'CGP-FN-659',
  name: '기절한 악마를 Z 로 치면 추가 피해를 받는다',
  platforms: ['windows'],
  precondition: ['폭탄에 기절한 악마가 있다'],
  params: null,
  expected: null,
});

const 기절배율 = defineCase({
  tcId: 'CGP-FN-813',
  name: '폭탄에 기절한 악마를 Z 로 치면 Z 피해를 1.5배 받는다',
  platforms: ['windows'],
  precondition: ['폭탄에 기절한 악마와 기절하지 않은 악마가 있다'],
  params: null,
  expected: z.object({
    배율: z.number().describe('기절한 악마가 받는 Z 피해 배율').default(1.5),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-022',
  name: '폭탄 — 쿨타임과 기절',
  platforms: ['windows'],
  precondition: [],
  cases: [쿨타임숫자, 폭탄쿨타임, 폭탄기절, 폭탄거리, 기절시간, 폭탄피해없음, 기절추가피해, 기절배율],
});

const 둘째맵 = '메리 크리스마스';
const 던질자리: [number, number] = [21.2, 14];
const 가까운수 = (값: number, 기대: number, 허용: number): number => (Math.abs(값 - 기대) <= 허용 ? 기대 : Math.round(값 * 100) / 100);

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);
  const 기록들: 폭탄기록[] = [];
  let 첫폭탄때 = NaN;
  let 배율잰것 = { 평소: 0, 기절: 0, 배율: NaN };

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(쿨타임숫자, async () => {
    await test.step('첫 맵 스테이지를 연다', async () => {
      await 다시판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('Q 로 폭탄을 던진다', async () => {
      await game.key('Q');
      첫폭탄때 = Date.now();
      await verify('Q 로 폭탄을 던지면 스테이지 화면에 폭탄 쿨타임 숫자가 보인다', await 판.폭탄쿨타임떴나(3_000), true);
    });
  });

  await test.case(폭탄쿨타임, async ({ params, expected }) => {
    await test.step('폭탄을 던진 뒤 바로 Q 를 다시 누른다', async () => {
      await game.key('Q');
      const 찬때 = await 된때(async () => (await 판.폭탄쿨타임값()) <= 0, 12, 100);
      const 걸린초 = (찬때 - 첫폭탄때) / 1000;
      await verify('폭탄을 던지면 5초 쿨타임이 지나야 다시 던질 수 있다', 가까운수(걸린초, expected.쿨타임초, params.허용오차초), expected.쿨타임초);
    });
  });

  await test.case(폭탄기절, async () => {
    await test.step('둘째 맵 메리 크리스마스에 들어가 악마가 다가오기를 기다린다', async () => {
      await 다시판에들어가기(game, { 맵: 둘째맵 });
      await verify('1웨이브 악마가 다가오고 있다', Number.isNaN(await 웨이브시작때(game, 1, 30)), false, { blocker: true });
    });
    await test.step('악마 쪽으로 폭탄을 던진다', async () => {
      const 기록 = await 폭탄으로기절시키기(game, 던질자리, [7, 9], 60);
      기록들.push(기록);
      await verify('악마 쪽으로 폭탄을 던지면 맞은 악마가 기절한다', 기록.기절함, true);
    });
  });

  await test.case(폭탄거리, async () => {
    await test.step('고양이 앞 7~9 거리의 악마에게 폭탄을 던진다', async () => {
      const 기록 = await 폭탄으로기절시키기(game, 던질자리, [7, 9], 60);
      기록들.push(기록);
      await verify('고양이 앞 7~9 거리의 악마에게 폭탄을 던지면 그 악마가 기절한다', 기록.던짐 && 기록.거리 >= 7 && 기록.거리 <= 9 && 기록.기절함, true);
    });
  });

  await test.case(기절시간, async ({ params, expected }) => {
    await test.step('기절한 악마의 기절 시간을 잰다', async () => {
      const 초 = [...기록들].reverse().find((기록) => 기록.기절함)?.기절초 ?? NaN;
      await verify('악마가 폭탄에 기절하면 기절은 약 3초 간다', 가까운수(초, expected.기절초, params.허용오차초), expected.기절초);
    });
  });

  await test.case(폭탄피해없음, async ({ expected }) => {
    await test.step('폭탄에 맞은 악마 체력을 읽는다', async () => {
      const 기록 = [...기록들].reverse().find((던진것) => 던진것.기절함);
      await verify('폭탄이 악마에 맞으면 악마 체력이 줄지 않는다', 기록 === undefined ? NaN : 기록.체력앞 - 기록.체력뒤, expected.줄어든체력);
    });
  });

  await test.case(기절추가피해, async () => {
    await test.step('둘째 맵을 다시 열고 악마가 다가오기를 기다린다', async () => {
      await 다시판에들어가기(game, { 맵: 둘째맵 });
      await verify('1웨이브 악마가 다가오고 있다', Number.isNaN(await 웨이브시작때(game, 1, 30)), false, { blocker: true });
    });
    await test.step('기절한 악마를 Z 로 친다', async () => {
      배율잰것 = await 기절배율읽기(game, 던질자리, 45);
      await verify('기절한 악마를 Z 로 치면 추가 피해를 받는다', 배율잰것.평소 > 0 && 배율잰것.기절 > 배율잰것.평소, true);
    });
  });

  await test.case(기절배율, async ({ expected }) => {
    await test.step('기절한 악마와 기절하지 않은 악마를 Z 로 한 대씩 친다', async () => {
      await verify('폭탄에 기절한 악마를 Z 로 치면 Z 피해를 1.5배 받는다', 배율잰것.배율, expected.배율);
    });
  });
});
