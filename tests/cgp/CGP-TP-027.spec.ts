import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  눈버섯느림배율재기,
  독뒤체력줆,
  독숨결봄,
  모서리자리,
  미리보기닫기,
  별꽃피해재기,
  별똥별봄,
  불꽃둘레안,
  불꽃같이맞음,
  세계수가까운악마맞음,
  식물값읽기,
  씨앗대상바뀜,
  씨앗봄,
  여럿얼림,
  자리에서심기,
  지켜보고회수,
  폭탄씨앗봄,
  회수하기,
} from './helpers/case-plant.helper.js';
import { 다시판에들어가기 } from './helpers/case-stage.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import type { 식물 } from './helpers/stage.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 식물표케이스 = defineCase({
  tcId: 'CGP-FN-846',
  name: '식물 다섯의 레벨별 값을 읽으면 레벨 1~5 의 피해 · 사거리 · 공격 간격 · 체력 · 다음 레벨 고기 · 회수 고기가 모두 맞다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  elements: [
    'plant:RedFlower_Level1',
    'plant:RedFlower_Level2',
    'plant:RedFlower_Level3',
    'plant:RedFlower_Level4',
    'plant:RedFlower_Level5',
    'plant:Blaster_Level1',
    'plant:Blaster_Level2',
    'plant:Blaster_Level3',
    'plant:Blaster_Level4',
    'plant:Blaster_Level5',
    'plant:Mushroom_Level1',
    'plant:Mushroom_Level2',
    'plant:Mushroom_Level3',
    'plant:Mushroom_Level4',
    'plant:Mushroom_Level5',
    'plant:Poisoner_Level1',
    'plant:Poisoner_Level2',
    'plant:Poisoner_Level3',
    'plant:Poisoner_Level4',
    'plant:Poisoner_Level5',
    'plant:Sniper_Level1',
    'plant:Sniper_Level2',
    'plant:Sniper_Level3',
    'plant:Sniper_Level4',
    'plant:Sniper_Level5',
  ],
  params: null,
  expected: null,
});

const 별꽃피해 = defineCase({
  tcId: 'CGP-FN-743',
  name: '아기별꽃 레벨 1 이 악마를 공격하면 악마가 받는 피해가 한 번에 40 이다',
  platforms: ['windows'],
  precondition: ['아기별꽃 레벨 1 이 심겨 있다'],
  params: z.object({
    관찰초: z.number().int().min(20).max(60).describe('악마가 맞을 때까지 지켜보는 시간(초) — 20 에서 60 사이').default(45),
  }),
  expected: z.object({
    피해: z.number().describe('아기별꽃 레벨 1 한 대 피해').default(40),
  }),
});

const 공격방식 = defineCase({
  tcId: 'CGP-FN-675',
  name: '아기별꽃을 심어 두면 맵 어디든 별똥별이 떨어진다',
  platforms: ['windows'],
  precondition: ['아기별꽃이 심겨 있다', '독뿡이가 심겨 있다', '쌍둥이 꽃이 심겨 있다', '불꽃이 심겨 있다', '눈 버섯이 심겨 있다'],
  params: z.object({
    관찰초: z.number().int().min(10).max(40).describe('식물마다 악마를 칠 때까지 지켜보는 시간(초) — 10 에서 40 사이').default(20),
  }),
  expected: null,
});

const 식물특기 = defineCase({
  tcId: 'CGP-FN-676',
  name: '아기별꽃을 심어 두면 세계수와 가장 가까운 악마가 공격받는다',
  platforms: ['windows'],
  precondition: ['아기별꽃이 심겨 있다', '독뿡이가 심겨 있다', '쌍둥이 꽃이 심겨 있다', '불꽃이 심겨 있다', '눈 버섯이 심겨 있다'],
  params: z.object({
    관찰초: z.number().int().min(10).max(40).describe('식물마다 특기를 지켜보는 시간(초) — 10 에서 40 사이').default(20),
  }),
  expected: null,
});

const 눈버섯느림 = defineCase({
  tcId: 'CGP-FN-740',
  name: '눈 버섯 레벨 1 에 악마가 얼면 이동 속도가 0.6배가 된다',
  platforms: ['windows'],
  precondition: ['눈 버섯 레벨 1 이 심겨 있다'],
  params: z.object({
    관찰초: z.number().int().min(10).max(60).describe('언 악마를 기다리는 시간(초) — 10 에서 60 사이').default(30),
  }),
  expected: z.object({
    배율: z.number().describe('눈 버섯 레벨 1 에 언 악마의 빠르기 배율').default(0.6),
  }),
});

const 불꽃둘레 = defineCase({
  tcId: 'CGP-FN-809',
  name: '불꽃이 한 방을 쏘면 맞은 자리 주변 3 안의 악마도 같이 피해를 입는다',
  platforms: ['windows'],
  precondition: ['불꽃이 심겨 있다'],
  params: z.object({
    관찰초: z.number().int().min(10).max(60).describe('악마가 몰릴 때까지 지켜보는 시간(초) — 10 에서 60 사이').default(30),
  }),
  expected: z.object({
    반경: z.number().describe('불꽃 한 방이 같이 치는 둘레 반경').default(3),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-027',
  name: '식물 다섯 — 식물 표와 공격',
  platforms: ['windows'],
  precondition: [],
  cases: [식물표케이스, 별꽃피해, 공격방식, 식물특기, 눈버섯느림, 불꽃둘레],
});

const 심을자리 = 모서리자리[0]!;

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  const 보관: { 식물: 식물 | null } = { 식물: null };
  const 꽃 = (): 식물 => {
    if (보관.식물 === null) throw new Error('심어 둔 식물이 없습니다');
    return 보관.식물;
  };
  const 심어두기 = async (종류: string): Promise<boolean> => {
    if (await new 스테이지화면(game).졌나().catch(() => true)) await 다시판에들어가기(game);
    보관.식물 = (await 자리에서심기(game, 심을자리, 종류)).식물;
    return 보관.식물 !== null;
  };

  await test.case(식물표케이스, async () => {
    await test.step('첫 맵 스테이지에 들어간다', async () => {
      const 판 = await 판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(), true, { blocker: true });
    });
    await test.step('첫 맵에서 식물 다섯의 레벨별 값을 확인한다', async () => {
      let 모두같다 = true;
      const RedFlower레벨1 = await 식물값읽기(game, 'RedFlower', 1);
      모두같다 = (await verify.element('불꽃 레벨 1 피해가 30 이다', 'plant:RedFlower_Level1', RedFlower레벨1[0], 30)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 1 사거리가 7 이다', 'plant:RedFlower_Level1', RedFlower레벨1[1], 7)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 1 공격 간격이 5 다', 'plant:RedFlower_Level1', RedFlower레벨1[2], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 1 체력이 5 다', 'plant:RedFlower_Level1', RedFlower레벨1[3], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 1 다음 레벨 고기가 5 다', 'plant:RedFlower_Level1', RedFlower레벨1[4], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 1 회수 고기가 5 다', 'plant:RedFlower_Level1', RedFlower레벨1[5], 5)) && 모두같다;
      const RedFlower레벨2 = await 식물값읽기(game, 'RedFlower', 2);
      모두같다 = (await verify.element('불꽃 레벨 2 피해가 50 이다', 'plant:RedFlower_Level2', RedFlower레벨2[0], 50)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 2 사거리가 7 이다', 'plant:RedFlower_Level2', RedFlower레벨2[1], 7)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 2 공격 간격이 4 다', 'plant:RedFlower_Level2', RedFlower레벨2[2], 4)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 2 체력이 5 다', 'plant:RedFlower_Level2', RedFlower레벨2[3], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 2 다음 레벨 고기가 10 이다', 'plant:RedFlower_Level2', RedFlower레벨2[4], 10)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 2 회수 고기가 7 이다', 'plant:RedFlower_Level2', RedFlower레벨2[5], 7)) && 모두같다;
      const RedFlower레벨3 = await 식물값읽기(game, 'RedFlower', 3);
      모두같다 = (await verify.element('불꽃 레벨 3 피해가 70 이다', 'plant:RedFlower_Level3', RedFlower레벨3[0], 70)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 3 사거리가 7 이다', 'plant:RedFlower_Level3', RedFlower레벨3[1], 7)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 3 공격 간격이 3 이다', 'plant:RedFlower_Level3', RedFlower레벨3[2], 3)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 3 체력이 5 다', 'plant:RedFlower_Level3', RedFlower레벨3[3], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 3 다음 레벨 고기가 15 다', 'plant:RedFlower_Level3', RedFlower레벨3[4], 15)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 3 회수 고기가 14 다', 'plant:RedFlower_Level3', RedFlower레벨3[5], 14)) && 모두같다;
      const RedFlower레벨4 = await 식물값읽기(game, 'RedFlower', 4);
      모두같다 = (await verify.element('불꽃 레벨 4 피해가 90 이다', 'plant:RedFlower_Level4', RedFlower레벨4[0], 90)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 4 사거리가 7 이다', 'plant:RedFlower_Level4', RedFlower레벨4[1], 7)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 4 공격 간격이 5 다', 'plant:RedFlower_Level4', RedFlower레벨4[2], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 4 체력이 5 다', 'plant:RedFlower_Level4', RedFlower레벨4[3], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 4 다음 레벨 고기가 25 다', 'plant:RedFlower_Level4', RedFlower레벨4[4], 25)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 4 회수 고기가 25 다', 'plant:RedFlower_Level4', RedFlower레벨4[5], 25)) && 모두같다;
      const RedFlower레벨5 = await 식물값읽기(game, 'RedFlower', 5);
      모두같다 = (await verify.element('불꽃 레벨 5 피해가 140 이다', 'plant:RedFlower_Level5', RedFlower레벨5[0], 140)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 5 사거리가 7 이다', 'plant:RedFlower_Level5', RedFlower레벨5[1], 7)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 5 공격 간격이 5 다', 'plant:RedFlower_Level5', RedFlower레벨5[2], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 5 체력이 5 다', 'plant:RedFlower_Level5', RedFlower레벨5[3], 5)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 5 다음 레벨 고기가 0 이다', 'plant:RedFlower_Level5', RedFlower레벨5[4], 0)) && 모두같다;
      모두같다 = (await verify.element('불꽃 레벨 5 회수 고기가 42 다', 'plant:RedFlower_Level5', RedFlower레벨5[5], 42)) && 모두같다;
      const Blaster레벨1 = await 식물값읽기(game, 'Blaster', 1);
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 1 피해가 10 이다', 'plant:Blaster_Level1', Blaster레벨1[0], 10)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 1 사거리가 7 이다', 'plant:Blaster_Level1', Blaster레벨1[1], 7)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 1 공격 간격이 3 이다', 'plant:Blaster_Level1', Blaster레벨1[2], 3)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 1 체력이 5 다', 'plant:Blaster_Level1', Blaster레벨1[3], 5)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 1 다음 레벨 고기가 5 다', 'plant:Blaster_Level1', Blaster레벨1[4], 5)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 1 회수 고기가 5 다', 'plant:Blaster_Level1', Blaster레벨1[5], 5)) && 모두같다;
      const Blaster레벨2 = await 식물값읽기(game, 'Blaster', 2);
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 2 피해가 20 이다', 'plant:Blaster_Level2', Blaster레벨2[0], 20)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 2 사거리가 8 이다', 'plant:Blaster_Level2', Blaster레벨2[1], 8)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 2 공격 간격이 3 이다', 'plant:Blaster_Level2', Blaster레벨2[2], 3)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 2 체력이 5 다', 'plant:Blaster_Level2', Blaster레벨2[3], 5)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 2 다음 레벨 고기가 10 이다', 'plant:Blaster_Level2', Blaster레벨2[4], 10)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 2 회수 고기가 7 이다', 'plant:Blaster_Level2', Blaster레벨2[5], 7)) && 모두같다;
      const Blaster레벨3 = await 식물값읽기(game, 'Blaster', 3);
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 3 피해가 30 이다', 'plant:Blaster_Level3', Blaster레벨3[0], 30)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 3 사거리가 10 이다', 'plant:Blaster_Level3', Blaster레벨3[1], 10)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 3 공격 간격이 3 이다', 'plant:Blaster_Level3', Blaster레벨3[2], 3)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 3 체력이 5 다', 'plant:Blaster_Level3', Blaster레벨3[3], 5)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 3 다음 레벨 고기가 15 다', 'plant:Blaster_Level3', Blaster레벨3[4], 15)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 3 회수 고기가 14 다', 'plant:Blaster_Level3', Blaster레벨3[5], 14)) && 모두같다;
      const Blaster레벨4 = await 식물값읽기(game, 'Blaster', 4);
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 4 피해가 40 이다', 'plant:Blaster_Level4', Blaster레벨4[0], 40)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 4 사거리가 10 이다', 'plant:Blaster_Level4', Blaster레벨4[1], 10)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 4 공격 간격이 3 이다', 'plant:Blaster_Level4', Blaster레벨4[2], 3)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 4 체력이 5 다', 'plant:Blaster_Level4', Blaster레벨4[3], 5)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 4 다음 레벨 고기가 25 다', 'plant:Blaster_Level4', Blaster레벨4[4], 25)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 4 회수 고기가 25 다', 'plant:Blaster_Level4', Blaster레벨4[5], 25)) && 모두같다;
      const Blaster레벨5 = await 식물값읽기(game, 'Blaster', 5);
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 5 피해가 50 이다', 'plant:Blaster_Level5', Blaster레벨5[0], 50)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 5 사거리가 11 이다', 'plant:Blaster_Level5', Blaster레벨5[1], 11)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 5 공격 간격이 3 이다', 'plant:Blaster_Level5', Blaster레벨5[2], 3)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 5 체력이 5 다', 'plant:Blaster_Level5', Blaster레벨5[3], 5)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 5 다음 레벨 고기가 0 이다', 'plant:Blaster_Level5', Blaster레벨5[4], 0)) && 모두같다;
      모두같다 = (await verify.element('쌍둥이 꽃 레벨 5 회수 고기가 42 다', 'plant:Blaster_Level5', Blaster레벨5[5], 42)) && 모두같다;
      const Mushroom레벨1 = await 식물값읽기(game, 'Mushroom', 1);
      모두같다 = (await verify.element('눈 버섯 레벨 1 피해가 1 이다', 'plant:Mushroom_Level1', Mushroom레벨1[0], 1)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 1 사거리가 8 이다', 'plant:Mushroom_Level1', Mushroom레벨1[1], 8)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 1 공격 간격이 4 다', 'plant:Mushroom_Level1', Mushroom레벨1[2], 4)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 1 체력이 5 다', 'plant:Mushroom_Level1', Mushroom레벨1[3], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 1 다음 레벨 고기가 3 이다', 'plant:Mushroom_Level1', Mushroom레벨1[4], 3)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 1 회수 고기가 5 다', 'plant:Mushroom_Level1', Mushroom레벨1[5], 5)) && 모두같다;
      const Mushroom레벨2 = await 식물값읽기(game, 'Mushroom', 2);
      모두같다 = (await verify.element('눈 버섯 레벨 2 피해가 2 다', 'plant:Mushroom_Level2', Mushroom레벨2[0], 2)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 2 사거리가 8 이다', 'plant:Mushroom_Level2', Mushroom레벨2[1], 8)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 2 공격 간격이 4 다', 'plant:Mushroom_Level2', Mushroom레벨2[2], 4)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 2 체력이 5 다', 'plant:Mushroom_Level2', Mushroom레벨2[3], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 2 다음 레벨 고기가 5 다', 'plant:Mushroom_Level2', Mushroom레벨2[4], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 2 회수 고기가 6 이다', 'plant:Mushroom_Level2', Mushroom레벨2[5], 6)) && 모두같다;
      const Mushroom레벨3 = await 식물값읽기(game, 'Mushroom', 3);
      모두같다 = (await verify.element('눈 버섯 레벨 3 피해가 3 이다', 'plant:Mushroom_Level3', Mushroom레벨3[0], 3)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 3 사거리가 8 이다', 'plant:Mushroom_Level3', Mushroom레벨3[1], 8)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 3 공격 간격이 4 다', 'plant:Mushroom_Level3', Mushroom레벨3[2], 4)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 3 체력이 5 다', 'plant:Mushroom_Level3', Mushroom레벨3[3], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 3 다음 레벨 고기가 7 이다', 'plant:Mushroom_Level3', Mushroom레벨3[4], 7)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 3 회수 고기가 9 다', 'plant:Mushroom_Level3', Mushroom레벨3[5], 9)) && 모두같다;
      const Mushroom레벨4 = await 식물값읽기(game, 'Mushroom', 4);
      모두같다 = (await verify.element('눈 버섯 레벨 4 피해가 4 다', 'plant:Mushroom_Level4', Mushroom레벨4[0], 4)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 4 사거리가 8 이다', 'plant:Mushroom_Level4', Mushroom레벨4[1], 8)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 4 공격 간격이 4 다', 'plant:Mushroom_Level4', Mushroom레벨4[2], 4)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 4 체력이 5 다', 'plant:Mushroom_Level4', Mushroom레벨4[3], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 4 다음 레벨 고기가 15 다', 'plant:Mushroom_Level4', Mushroom레벨4[4], 15)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 4 회수 고기가 14 다', 'plant:Mushroom_Level4', Mushroom레벨4[5], 14)) && 모두같다;
      const Mushroom레벨5 = await 식물값읽기(game, 'Mushroom', 5);
      모두같다 = (await verify.element('눈 버섯 레벨 5 피해가 5 다', 'plant:Mushroom_Level5', Mushroom레벨5[0], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 5 사거리가 8 이다', 'plant:Mushroom_Level5', Mushroom레벨5[1], 8)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 5 공격 간격이 4 다', 'plant:Mushroom_Level5', Mushroom레벨5[2], 4)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 5 체력이 5 다', 'plant:Mushroom_Level5', Mushroom레벨5[3], 5)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 5 다음 레벨 고기가 0 이다', 'plant:Mushroom_Level5', Mushroom레벨5[4], 0)) && 모두같다;
      모두같다 = (await verify.element('눈 버섯 레벨 5 회수 고기가 25 다', 'plant:Mushroom_Level5', Mushroom레벨5[5], 25)) && 모두같다;
      const Poisoner레벨1 = await 식물값읽기(game, 'Poisoner', 1);
      모두같다 = (await verify.element('독뿡이 레벨 1 피해가 1 이다', 'plant:Poisoner_Level1', Poisoner레벨1[0], 1)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 1 사거리가 5 다', 'plant:Poisoner_Level1', Poisoner레벨1[1], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 1 공격 간격이 4 다', 'plant:Poisoner_Level1', Poisoner레벨1[2], 4)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 1 체력이 5 다', 'plant:Poisoner_Level1', Poisoner레벨1[3], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 1 다음 레벨 고기가 5 다', 'plant:Poisoner_Level1', Poisoner레벨1[4], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 1 회수 고기가 5 다', 'plant:Poisoner_Level1', Poisoner레벨1[5], 5)) && 모두같다;
      const Poisoner레벨2 = await 식물값읽기(game, 'Poisoner', 2);
      모두같다 = (await verify.element('독뿡이 레벨 2 피해가 2 다', 'plant:Poisoner_Level2', Poisoner레벨2[0], 2)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 2 사거리가 5 다', 'plant:Poisoner_Level2', Poisoner레벨2[1], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 2 공격 간격이 4 다', 'plant:Poisoner_Level2', Poisoner레벨2[2], 4)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 2 체력이 5 다', 'plant:Poisoner_Level2', Poisoner레벨2[3], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 2 다음 레벨 고기가 10 이다', 'plant:Poisoner_Level2', Poisoner레벨2[4], 10)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 2 회수 고기가 7 이다', 'plant:Poisoner_Level2', Poisoner레벨2[5], 7)) && 모두같다;
      const Poisoner레벨3 = await 식물값읽기(game, 'Poisoner', 3);
      모두같다 = (await verify.element('독뿡이 레벨 3 피해가 3 이다', 'plant:Poisoner_Level3', Poisoner레벨3[0], 3)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 3 사거리가 5 다', 'plant:Poisoner_Level3', Poisoner레벨3[1], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 3 공격 간격이 4 다', 'plant:Poisoner_Level3', Poisoner레벨3[2], 4)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 3 체력이 5 다', 'plant:Poisoner_Level3', Poisoner레벨3[3], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 3 다음 레벨 고기가 15 다', 'plant:Poisoner_Level3', Poisoner레벨3[4], 15)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 3 회수 고기가 14 다', 'plant:Poisoner_Level3', Poisoner레벨3[5], 14)) && 모두같다;
      const Poisoner레벨4 = await 식물값읽기(game, 'Poisoner', 4);
      모두같다 = (await verify.element('독뿡이 레벨 4 피해가 4 다', 'plant:Poisoner_Level4', Poisoner레벨4[0], 4)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 4 사거리가 5 다', 'plant:Poisoner_Level4', Poisoner레벨4[1], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 4 공격 간격이 4 다', 'plant:Poisoner_Level4', Poisoner레벨4[2], 4)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 4 체력이 5 다', 'plant:Poisoner_Level4', Poisoner레벨4[3], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 4 다음 레벨 고기가 25 다', 'plant:Poisoner_Level4', Poisoner레벨4[4], 25)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 4 회수 고기가 25 다', 'plant:Poisoner_Level4', Poisoner레벨4[5], 25)) && 모두같다;
      const Poisoner레벨5 = await 식물값읽기(game, 'Poisoner', 5);
      모두같다 = (await verify.element('독뿡이 레벨 5 피해가 7 이다', 'plant:Poisoner_Level5', Poisoner레벨5[0], 7)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 5 사거리가 5 다', 'plant:Poisoner_Level5', Poisoner레벨5[1], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 5 공격 간격이 4 다', 'plant:Poisoner_Level5', Poisoner레벨5[2], 4)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 5 체력이 5 다', 'plant:Poisoner_Level5', Poisoner레벨5[3], 5)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 5 다음 레벨 고기가 0 이다', 'plant:Poisoner_Level5', Poisoner레벨5[4], 0)) && 모두같다;
      모두같다 = (await verify.element('독뿡이 레벨 5 회수 고기가 42 다', 'plant:Poisoner_Level5', Poisoner레벨5[5], 42)) && 모두같다;
      const Sniper레벨1 = await 식물값읽기(game, 'Sniper', 1);
      모두같다 = (await verify.element('아기별꽃 레벨 1 피해가 40 이다', 'plant:Sniper_Level1', Sniper레벨1[0], 40)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 1 사거리가 1000 이다', 'plant:Sniper_Level1', Sniper레벨1[1], 1000)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 1 공격 간격이 4 다', 'plant:Sniper_Level1', Sniper레벨1[2], 4)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 1 체력이 5 다', 'plant:Sniper_Level1', Sniper레벨1[3], 5)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 1 다음 레벨 고기가 5 다', 'plant:Sniper_Level1', Sniper레벨1[4], 5)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 1 회수 고기가 5 다', 'plant:Sniper_Level1', Sniper레벨1[5], 5)) && 모두같다;
      const Sniper레벨2 = await 식물값읽기(game, 'Sniper', 2);
      모두같다 = (await verify.element('아기별꽃 레벨 2 피해가 80 이다', 'plant:Sniper_Level2', Sniper레벨2[0], 80)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 2 사거리가 1000 이다', 'plant:Sniper_Level2', Sniper레벨2[1], 1000)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 2 공격 간격이 4 다', 'plant:Sniper_Level2', Sniper레벨2[2], 4)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 2 체력이 5 다', 'plant:Sniper_Level2', Sniper레벨2[3], 5)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 2 다음 레벨 고기가 10 이다', 'plant:Sniper_Level2', Sniper레벨2[4], 10)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 2 회수 고기가 7 이다', 'plant:Sniper_Level2', Sniper레벨2[5], 7)) && 모두같다;
      const Sniper레벨3 = await 식물값읽기(game, 'Sniper', 3);
      모두같다 = (await verify.element('아기별꽃 레벨 3 피해가 120 이다', 'plant:Sniper_Level3', Sniper레벨3[0], 120)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 3 사거리가 1000 이다', 'plant:Sniper_Level3', Sniper레벨3[1], 1000)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 3 공격 간격이 4 다', 'plant:Sniper_Level3', Sniper레벨3[2], 4)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 3 체력이 5 다', 'plant:Sniper_Level3', Sniper레벨3[3], 5)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 3 다음 레벨 고기가 15 다', 'plant:Sniper_Level3', Sniper레벨3[4], 15)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 3 회수 고기가 14 다', 'plant:Sniper_Level3', Sniper레벨3[5], 14)) && 모두같다;
      const Sniper레벨4 = await 식물값읽기(game, 'Sniper', 4);
      모두같다 = (await verify.element('아기별꽃 레벨 4 피해가 160 이다', 'plant:Sniper_Level4', Sniper레벨4[0], 160)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 4 사거리가 1000 이다', 'plant:Sniper_Level4', Sniper레벨4[1], 1000)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 4 공격 간격이 4 다', 'plant:Sniper_Level4', Sniper레벨4[2], 4)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 4 체력이 5 다', 'plant:Sniper_Level4', Sniper레벨4[3], 5)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 4 다음 레벨 고기가 25 다', 'plant:Sniper_Level4', Sniper레벨4[4], 25)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 4 회수 고기가 25 다', 'plant:Sniper_Level4', Sniper레벨4[5], 25)) && 모두같다;
      const Sniper레벨5 = await 식물값읽기(game, 'Sniper', 5);
      모두같다 = (await verify.element('아기별꽃 레벨 5 피해가 200 이다', 'plant:Sniper_Level5', Sniper레벨5[0], 200)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 5 사거리가 1000 이다', 'plant:Sniper_Level5', Sniper레벨5[1], 1000)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 5 공격 간격이 4 다', 'plant:Sniper_Level5', Sniper레벨5[2], 4)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 5 체력이 5 다', 'plant:Sniper_Level5', Sniper레벨5[3], 5)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 5 다음 레벨 고기가 0 이다', 'plant:Sniper_Level5', Sniper레벨5[4], 0)) && 모두같다;
      모두같다 = (await verify.element('아기별꽃 레벨 5 회수 고기가 42 다', 'plant:Sniper_Level5', Sniper레벨5[5], 42)) && 모두같다;
      await verify('레벨 1~5 의 피해 · 사거리 · 공격 간격 · 체력 · 다음 레벨 고기 · 회수 고기가 모두 맞다', 모두같다, true);
    });
  });

  await test.case(별꽃피해, async ({ params, expected }) => {
    await test.step('첫 맵에 아기별꽃 레벨 1 을 심는다', async () => {
      await verify('아기별꽃 레벨 1 이 심겨 있다', await 심어두기('Sniper'), true, { blocker: true });
    });
    await test.step('아기별꽃 레벨 1 의 1회 공격 피해를 측정한다', async () => {
      const 잰 = await 별꽃피해재기(game, 꽃(), params.관찰초);
      await 회수하기(game, 꽃());
      await verify('악마가 받는 피해가 한 번에 40 이다', 잰.피해, expected.피해);
    });
  });

  await test.case(공격방식, async ({ params }) => {
    await test.step('첫 맵에 아기별꽃을 심는다', async () => {
      await verify('아기별꽃이 심겨 있다', await 심어두기('Sniper'), true, { blocker: true });
    });
    await test.step('아기별꽃이 악마를 공격할 때까지 기다린다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 별똥별봄(game));
      await verify('맵 어디든 별똥별이 떨어진다', 봤다, true);
    });
    await test.step('첫 맵에 독뿡이를 심는다', async () => {
      await verify('독뿡이가 심겨 있다', await 심어두기('Poisoner'), true, { blocker: true });
    });
    await test.step('독뿡이가 악마를 공격할 때까지 기다린다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 독숨결봄(game));
      await verify('독뿡이는 가까운 악마 쪽으로 독 숨결을 내뿜는다', 봤다, true);
    });
    await test.step('첫 맵에 쌍둥이 꽃을 심는다', async () => {
      await verify('쌍둥이 꽃이 심겨 있다', await 심어두기('Blaster'), true, { blocker: true });
    });
    await test.step('쌍둥이 꽃이 악마를 공격할 때까지 기다린다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 씨앗봄(game));
      await verify('쌍둥이 꽃은 가까운 악마에게 유도 씨앗을 날린다', 봤다, true);
    });
    await test.step('첫 맵에 불꽃을 심는다', async () => {
      await verify('불꽃이 심겨 있다', await 심어두기('RedFlower'), true, { blocker: true });
    });
    await test.step('불꽃이 악마를 공격할 때까지 기다린다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 폭탄씨앗봄(game));
      await verify('불꽃은 가까운 악마에게 폭탄 씨앗을 날린다', 봤다, true);
    });
    await test.step('첫 맵에 눈 버섯을 심는다', async () => {
      await verify('눈 버섯이 심겨 있다', await 심어두기('Mushroom'), true, { blocker: true });
    });
    await test.step('눈 버섯이 악마를 공격할 때까지 기다린다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 여럿얼림(game));
      await verify('눈 버섯은 주변 악마 여럿을 얼려 느리게 만든다', 봤다, true);
    });
  });

  await test.case(식물특기, async ({ params }) => {
    await test.step('특기를 확인하려고 첫 맵에 아기별꽃을 심는다', async () => {
      await verify('아기별꽃이 심겨 있다', await 심어두기('Sniper'), true, { blocker: true });
    });
    await test.step('아기별꽃이 공격한 악마를 확인한다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 세계수가까운악마맞음(game));
      await verify('세계수와 가장 가까운 악마가 공격받는다', 봤다, true);
    });
    await test.step('특기를 확인하려고 첫 맵에 독뿡이를 심는다', async () => {
      await verify('독뿡이가 심겨 있다', await 심어두기('Poisoner'), true, { blocker: true });
    });
    await test.step('독에 맞은 악마의 체력 변화를 확인한다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 독뒤체력줆(game));
      await verify('독뿡이의 독은 악마에게 지속 피해를 입힌다', 봤다, true);
    });
    await test.step('특기를 확인하려고 첫 맵에 쌍둥이 꽃을 심는다', async () => {
      await verify('쌍둥이 꽃이 심겨 있다', await 심어두기('Blaster'), true, { blocker: true });
    });
    await test.step('유도 씨앗의 대상이 사라진 뒤 씨앗이 날아가는 방향을 확인한다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 씨앗대상바뀜(game));
      await verify('대상이 사라진 뒤 쌍둥이 꽃의 유도 씨앗이 주변의 다른 악마에게 날아간다', 봤다, true);
    });
    await test.step('특기를 확인하려고 첫 맵에 불꽃을 심는다', async () => {
      await verify('불꽃이 심겨 있다', await 심어두기('RedFlower'), true, { blocker: true });
    });
    await test.step('폭탄 씨앗이 터진 자리 주변 악마의 체력을 확인한다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 불꽃같이맞음(game));
      await verify('불꽃의 폭탄 씨앗은 주변 악마 모두에게 피해를 입힌다', 봤다, true);
    });
    await test.step('특기를 확인하려고 첫 맵에 눈 버섯을 심는다', async () => {
      await verify('눈 버섯이 심겨 있다', await 심어두기('Mushroom'), true, { blocker: true });
    });
    await test.step('눈 버섯이 악마를 얼리는 순서를 확인한다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 여럿얼림(game));
      await verify('눈 버섯은 아직 느려지지 않은 악마부터 얼린다', 봤다, true);
    });
  });

  await test.case(눈버섯느림, async ({ params, expected }) => {
    await test.step('얼림을 측정하려고 첫 맵에 눈 버섯 레벨 1 을 심는다', async () => {
      await verify('눈 버섯 레벨 1 이 심겨 있다', await 심어두기('Mushroom'), true, { blocker: true });
    });
    await test.step('눈 버섯에 언 악마의 이동 속도를 측정한다', async () => {
      const 배율 = await 눈버섯느림배율재기(game, 꽃(), params.관찰초);
      await verify('이동 속도가 0.6배가 된다', 배율, expected.배율);
    });
  });

  await test.case(불꽃둘레, async ({ params, expected }) => {
    await test.step('악마를 맞힐 수 있는 자리에 불꽃을 심는다', async () => {
      await verify('불꽃이 심겨 있다', await 심어두기('RedFlower'), true, { blocker: true });
    });
    await test.step('불꽃 한 방이 맞은 자리 주변 악마의 체력을 확인한다', async () => {
      const 봤다 = await 지켜보고회수(game, 꽃(), params.관찰초, 불꽃둘레안(game, expected.반경));
      await verify('맞은 자리 주변 3 안의 악마도 같이 피해를 입는다', 봤다, true);
    });
  });

});
