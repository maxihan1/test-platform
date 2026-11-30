import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { Z거리로맞히기, Z누르고있기, 가득찬뒤최대스태미나, 다시눌러야달리나, 다시판에들어가기, 달리며스태미나읽기, 바닥까지달리기, 방어식물, 오른쪽길끝자리, 왼쪽쌍둥이심기, 움직인방향, 웨이브시작때, 자리로걷기, 스태미나가찰때까지 } from './helpers/case-stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 방향키 = defineCase({
  tcId: 'CGP-FN-776',
  name: '↑ 를 누르면 고양이가 위로 움직인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: z.object({
    위: z.string().describe('↑ 를 눌렀을 때 움직인 방향').default('위'),
    아래: z.string().describe('↓ 를 눌렀을 때 움직인 방향').default('아래'),
    왼쪽: z.string().describe('← 를 눌렀을 때 움직인 방향').default('왼쪽'),
    오른쪽: z.string().describe('→ 를 눌렀을 때 움직인 방향').default('오른쪽'),
  }),
});

const 스태미나 = defineCase({
  tcId: 'CGP-FN-771',
  name: 'Space 를 누른 채 달리면 스태미나가 준다',
  platforms: ['windows'],
  precondition: ['스태미나가 가득 차 있다', '스태미나가 바닥났다'],
  elements: ['object:Player'],
  params: null,
  expected: null,
});

const 스태미나최대 = defineCase({
  tcId: 'CGP-FN-772',
  name: '스태미나가 다 차면 10 이다',
  platforms: ['windows'],
  precondition: ['고양이가 서 있다', '스태미나가 다 차 있다'],
  techniques: ['경계값 분석'],
  elements: ['object:Player'],
  params: null,
  expected: z.object({
    최대: z.number().describe('스태미나 최대값').default(10),
    넘는값: z.number().describe('스태미나가 넘지 않는 값').default(11),
  }),
});

const 다시누르기 = defineCase({
  tcId: 'CGP-FN-773',
  name: '스태미나가 바닥나면 Space 를 떼었다가 다시 눌러야 달린다',
  platforms: ['windows'],
  precondition: ['스태미나가 바닥났다'],
  params: null,
  expected: null,
});

const 공격거리 = defineCase({
  tcId: 'CGP-FN-774',
  name: '악마가 2 안에 있을 때 Z 를 누르면 그 악마가 맞는다',
  platforms: ['windows'],
  precondition: ['1웨이브 악마가 다가오고 있다'],
  params: z.object({
    안쪽거리: z.number().min(0.5).max(1.9).describe('악마와 서는 안쪽 거리 — 2 안에 드는 1~1.8').default(1.5),
    바깥거리: z.number().min(2.2).max(4).describe('악마와 서는 바깥 거리 — 2 밖에 드는 2.5~3.5').default(2.8),
  }),
  expected: z.object({
    안: z.string().describe('2 안에서 Z 를 눌렀을 때').default('맞음'),
    밖: z.string().describe('2 밖에서 Z 를 눌렀을 때').default('안 맞음'),
  }),
});

const 누르고있기 = defineCase({
  tcId: 'CGP-FN-775',
  name: 'Z 를 누르고 있으면 떼기 전까지 공격 동작이 이어진다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-023',
  name: '고양이 걷기 · 달리기 · 공격',
  platforms: ['windows'],
  precondition: [],
  cases: [방향키, 스태미나, 스태미나최대, 다시누르기, 공격거리, 누르고있기],
});

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(방향키, async ({ expected }) => {
    await test.step('첫 맵에 식물을 심고 길 끝 옆으로 간다', async () => {
      await 다시판에들어가기(game, { 식물들: 방어식물 });
      await 왼쪽쌍둥이심기(game);
      await 자리로걷기(game, [[21, 30], [28, 34.3], 오른쪽길끝자리]);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('↑ 를 누른다', async () => {
      await verify('↑ 를 누르면 고양이가 위로 움직인다', await 움직인방향(game, 'UpArrow'), expected.위);
    });
    await test.step('↓ 를 누른다', async () => {
      await verify('↓ 를 누를 때는 고양이가 아래로 움직인다', await 움직인방향(game, 'DownArrow'), expected.아래);
    });
    await test.step('← 를 누른다', async () => {
      await verify('← 를 누를 때는 고양이가 왼쪽으로 움직인다', await 움직인방향(game, 'LeftArrow'), expected.왼쪽);
    });
    await test.step('→ 를 누른다', async () => {
      await verify('→ 를 누를 때는 고양이가 오른쪽으로 움직인다', await 움직인방향(game, 'RightArrow'), expected.오른쪽);
    });
  });

  await test.case(스태미나, async () => {
    await test.step('스태미나가 가득 차기를 기다린다', async () => {
      await verify('스태미나가 가득 차 있다', (await 스태미나가찰때까지(game, 9.9, 20)) >= 9.9, true, { blocker: true });
    });
    await test.step('Space 와 방향키를 같이 눌러 달린다', async () => {
      const 잰것 = await 달리며스태미나읽기(game, 'RightArrow', 1.5);
      await verify('Space 를 누른 채 달리면 스태미나가 준다', 잰것.끝 < 잰것.처음, true);
    });
    await test.step('스태미나가 바닥날 때까지 달린다', async () => {
      const 바닥 = await 바닥까지달리기(game, 25);
      await verify('스태미나가 바닥난 뒤에는 걷기 빠르기로 떨어진다', 바닥.바닥남 && 바닥.바닥뒤빠르기 <= 바닥.걷기빠르기 + 0.5, true);
    });
    await test.step('스태미나가 바닥난 뒤 스태미나를 다시 읽는다', async () => {
      const 앞 = await 판.스태미나();
      await verify('스태미나가 바닥난 뒤에는 스태미나가 다시 찬다', (await 스태미나가찰때까지(game, 앞 + 1, 10)) > 앞, true);
    });
  });

  await test.case(스태미나최대, async ({ expected }) => {
    await test.step('스태미나가 다 찰 때까지 서서 기다린다', async () => {
      const 값 = await 스태미나가찰때까지(game, 9.95, 25);
      await verify('스태미나가 다 차면 10 이다', Math.round(값 * 10) / 10, expected.최대);
    });
    await test.step('다 찬 뒤에도 더 기다려 스태미나를 읽는다', async () => {
      const 최대 = await 가득찬뒤최대스태미나(game, 2);
      await verify('스태미나는 다 찬 뒤에도 11 이 되지 않는다', 최대 >= expected.넘는값, false);
    });
  });

  await test.case(다시누르기, async () => {
    await test.step('Space 를 떼었다가 다시 눌러 달린다', async () => {
      await verify('스태미나가 바닥나면 Space 를 떼었다가 다시 눌러야 달린다', await 다시눌러야달리나(game), true);
    });
  });

  await test.case(공격거리, async ({ params, expected }) => {
    await test.step('고양이를 길 끝 옆으로 되돌린다', async () => {
      await 자리로걷기(game, [오른쪽길끝자리], 12);
    });
    await test.step('1웨이브 악마가 오기를 기다린다', async () => {
      await verify('1웨이브 악마가 다가오고 있다', Number.isNaN(await 웨이브시작때(game, 1, 30)), false, { blocker: true });
    });
    await test.step('악마와 2 안에서 Z 를 누른다', async () => {
      await verify('악마가 2 안에 있을 때 Z 를 누르면 그 악마가 맞는다', await Z거리로맞히기(game, params.안쪽거리, 40), expected.안);
    });
    await test.step('악마와 2 밖에서 Z 를 누른다', async () => {
      await verify('2 밖에 있는 악마는 Z 에 맞지 않는다', await Z거리로맞히기(game, params.바깥거리, 20), expected.밖);
    });
  });

  await test.case(누르고있기, async () => {
    await test.step('Z 를 누른 채로 둔다', async () => {
      await verify('Z 를 누르고 있으면 떼기 전까지 공격 동작이 이어진다', (await Z누르고있기(game, 2)) >= 0.9, true);
    });
  });
});
