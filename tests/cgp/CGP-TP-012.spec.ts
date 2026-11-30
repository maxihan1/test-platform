import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { Z로악마처치, 다시판에들어가기, 된때, 무기그림읽기, 방어식물, 오른쪽길끝자리, 왼쪽쌍둥이심기, 자리로걷기, 패배까지걸린초 } from './helpers/case-stage.helper.js';
import { 지금장면, 캐릭터선택으로, 판에들어가기 } from './helpers/flow.helper.js';
import { 결과창 } from './pages/result.page.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 직접처치점수 = defineCase({
  tcId: 'CGP-FN-682',
  name: '고양이가 Z 로 악마를 처치하면 결과 창 「직접 처치」 점수가 처치한 악마 하나당 1점이다',
  platforms: ['windows'],
  precondition: ['첫 맵에 들어가 있다'],
  params: null,
  expected: z.object({
    점수: z.number().describe('악마 하나를 처치한 점수').default(1),
  }),
});

const 식물처치점수 = defineCase({
  tcId: 'CGP-FN-681',
  name: '내가 심은 식물이 악마를 처치하면 결과 창 「식물 처치」 점수가 식물이 처치한 악마 수와 같다',
  platforms: ['windows'],
  precondition: ['내가 심은 식물이 악마를 처치한 스테이지가 끝났다'],
  params: null,
  expected: null,
});

const 진뒤다시 = defineCase({
  tcId: 'CGP-FN-657',
  name: '스테이지에서 지고 결과 창에서 Enter 를 누르면 캐릭터 선택 화면으로 돌아간다',
  platforms: ['windows'],
  precondition: ['진 스테이지의 결과 창이 떠 있다', '스테이지에서 진 뒤 캐릭터 선택 화면에 있다'],
  params: null,
  expected: z.object({
    장면: z.string().describe('결과 창 뒤 장면 이름').default('CharSelectLocal'),
  }),
});

const 식물칸남음 = defineCase({
  tcId: 'CGP-FN-781',
  name: '진 뒤 캐릭터 선택 화면으로 돌아오면 식물 슬롯 셋에 이전 스테이지에서 고른 아기별꽃 · 쌍둥이 꽃 · 불 꽃이 그대로 있다',
  platforms: ['windows'],
  precondition: ['스테이지에서 진 뒤 캐릭터 선택 화면에 있다'],
  params: null,
  expected: z.object({
    칸들: z.string().describe('앞 판에서 고른 식물 칸 셋').default(방어식물.join(', ')),
  }),
});

const 무기그림 = defineCase({
  tcId: 'CGP-FN-777',
  name: '스테이지에 다시 들어가면 고양이가 든 무기 그림이 이전 스테이지와 다르다',
  platforms: ['windows'],
  precondition: ['진 뒤 첫 맵에 다시 들어갔다가 캐릭터 선택 화면으로 돌아와 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-012',
  name: '점수와 다시 들어가기 — 처치 점수 · 진 뒤 캐릭터 선택',
  platforms: ['windows'],
  precondition: [],
  cases: [직접처치점수, 식물처치점수, 진뒤다시, 식물칸남음, 무기그림],
});

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);
  const 결과 = new 결과창(game);
  const 무기들: number[] = [];
  let 직접킬 = 0;
  let 전체처치 = NaN;

  await test.cleanup('정리할 것이 없다', async () => undefined);

  await test.case(직접처치점수, async ({ expected }) => {
    let 열린때 = 0;
    await test.step('식물 셋을 골라 첫 맵에 들어간다', async () => {
      await 다시판에들어가기(game, { 식물들: 방어식물 });
      열린때 = Date.now();
      무기들.push(await 무기그림읽기(game));
      await 왼쪽쌍둥이심기(game);
      await 자리로걷기(game, [[21, 30], [28, 34.3], 오른쪽길끝자리]);
      await verify('첫 맵에 들어가 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('Z 로 악마를 처치한 뒤 스테이지가 끝날 때까지 기다린다', async () => {
      for (let i = 0; i < 3; i++) if ((await Z로악마처치(game, 50, 1.7)).처치함) 직접킬 += 1;
      await 패배까지걸린초(game, 열린때, 95);
      전체처치 = await 판.처치수().catch(() => NaN);
      await 결과.끝연출에서엔터().catch(() => undefined);
      const 점수 = Number(await 결과.칸값('직접 처치').catch(() => NaN));
      await verify('결과 창 「직접 처치」 점수가 처치한 악마 하나당 1점이다', 직접킬 > 0 ? 점수 / 직접킬 : NaN, expected.점수);
    });
  });

  await test.case(식물처치점수, async () => {
    await test.step('결과 창의 「식물 처치」와 「총점」을 확인한다', async () => {
      const 식물점수 = Number(await 결과.칸값('식물 처치').catch(() => NaN));
      const 기대 = 전체처치 - 직접킬;
      await verify('결과 창 「식물 처치」 점수가 식물이 처치한 악마 수와 같다', 기대 > 0 ? 식물점수 : NaN, 기대);
      const 직접점수 = Number(await 결과.칸값('직접 처치').catch(() => NaN));
      await verify('결과 창 「총점」이 「직접 처치」와 「식물 처치」를 더한 값이다', Number(await 결과.칸값('총점').catch(() => NaN)), 직접점수 + 식물점수);
    });
  });

  await test.case(진뒤다시, async ({ expected }) => {
    await test.step('결과 창에서 Enter 를 누른다', async () => {
      await 결과.캐릭터선택으로().catch(() => undefined);
      await verify('캐릭터 선택 화면으로 돌아간다', await 지금장면(game).catch(() => ''), expected.장면);
    });
    await test.step('같은 키 순서로 첫 맵에 다시 들어간다', async () => {
      const 열림 = await 판에들어가기(game, { 식물들: 방어식물 }).then(() => true, () => false);
      무기들.push(await 무기그림읽기(game));
      await verify('첫 맵 스테이지가 다시 열린다', 열림, true);
    });
  });

  await test.case(식물칸남음, async ({ expected }) => {
    await test.step('일시정지 창에서 「로비」를 눌러 캐릭터 선택 화면으로 돌아온다', async () => {
      await (await 판.일시정지열기()).누르기('로비');
      await verify('캐릭터 선택 화면에 있다', Number.isNaN(await 된때(async () => (await 지금장면(game)) === 'CharSelectLocal', 30)), false, { blocker: true });
    });
    await test.step('캐릭터 선택 화면에서 식물 슬롯을 확인한다', async () => {
      const 화면 = await 캐릭터선택으로(game);
      await verify('식물 슬롯 셋에 이전 스테이지에서 고른 아기별꽃 · 쌍둥이 꽃 · 불 꽃이 그대로 있다', (await 화면.칸셋읽기()).join(', '), expected.칸들);
    });
  });

  await test.case(무기그림, async () => {
    const 앞 = 무기들[무기들.length - 1] ?? NaN;
    await test.step('이전 스테이지에서 고양이가 든 무기 그림을 확인한다', async () => {
      await verify('진 뒤 첫 맵에 다시 들어갔다가 캐릭터 선택 화면으로 돌아와 있다', Number.isFinite(앞), true, { blocker: true });
    });
    await test.step('첫 맵에 다시 들어가 무기 그림을 확인한다', async () => {
      await 판에들어가기(game, { 식물들: 방어식물 });
      await verify('고양이가 든 무기 그림이 이전 스테이지와 다르다', (await 무기그림읽기(game)) !== 앞, true);
    });
  });
});
