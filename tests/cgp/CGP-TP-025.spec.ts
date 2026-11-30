import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고양이되돌리기, 고양이종류읽기, 별꽃곁에심기, 악마고양이인가, 오라덤읽기, 지금고양이 } from './helpers/case-menu.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import { 함정키찾기 } from './helpers/hit.helper.js';
import { 걸어가기, type 식물 } from './helpers/stage.helper.js';

const 표밖키들 = [
  'T', 'G', 'V', 'B', 'H', 'Y', 'U', 'I', 'O', 'P',
  'Alpha1', 'Alpha2', 'Alpha3', 'Alpha4',
  'LeftControl', 'LeftAlt', 'RightShift', 'RightControl', 'Backspace',
  'Mouse1', 'Mouse2',
  'N', 'M', 'K', 'L', 'J', 'R',
  'W', 'A', 'S', 'D',
];

const 악마안됨 = defineCase({
  tcId: 'CGP-FN-817',
  name: '1인 판에 들어가면 고양이가 악마가 되지 않는다',
  platforms: ['windows'],
  precondition: ['루미 1P 로 첫 맵에 들어가 있다'],
  elements: ['object:Player'],
  params: null,
  expected: null,
});

const 함정키 = defineCase({
  tcId: 'CGP-FN-750',
  name: '1인 판에서 조작 표에 없는 키를 누르면 함정이 놓이지 않는다',
  platforms: ['windows'],
  precondition: ['루미 1P 로 첫 맵에 들어가 있다'],
  elements: ['object:Player'],
  params: null,
  expected: null,
});

const 용감한기운 = defineCase({
  tcId: 'CGP-FN-744',
  name: '식물이 루미에게서 7 안에 있으면 피해가 1.2배가 된다',
  platforms: ['windows'],
  precondition: ['루미 곁에 아기별꽃 레벨 1 이 있다'],
  elements: ['object:Player'],
  params: null,
  expected: z.object({
    안쪽배율: z.number().describe('루미에게서 7 안에 있는 식물의 피해 배율').default(1.2),
  }),
});

const 색칸 = z.object({
  색자리: z.string().describe('색을 읽을 오브젝트 주소와 칸 — 「주소 · 컴포넌트.칸」 꼴'),
});

const 일피색 = defineCase({
  tcId: 'CGP-FN-678',
  name: '1P 로 판에 들어가면 1P 번호 색이 주황이다',
  platforms: ['windows'],
  precondition: ['루미 1P 로 첫 맵에 들어가 있다'],
  held: '보류 — 이름표 · 미니맵 점 · 식물 바닥 원의 색을 읽는 칸을 모른다(해 본 것: 20261130004458647-빠진칸살펴보기.json · 고양이 색 번호 0 만 읽히고 이름표에 그림 색 칸이 없음 1번)',
  params: 색칸,
  expected: z.object({ 주황: z.string().describe('주황으로 읽히는 색 값') }),
});

const 이름표미니맵 = defineCase({
  tcId: 'CGP-FN-679',
  name: '판에 들어가면 플레이어 이름표와 미니맵 점이 같은 색이다',
  platforms: ['windows'],
  precondition: ['루미 1P 로 첫 맵에 들어가 있다'],
  held: '보류 — 이름표 · 미니맵 점 · 식물 바닥 원의 색을 읽는 칸을 모른다(해 본 것: 20261130004458647-빠진칸살펴보기.json · 고양이 색 번호 0 만 읽히고 이름표에 그림 색 칸이 없음 1번)',
  params: z.object({
    이름표자리: z.string().describe('이름표 색을 읽을 주소와 칸 — 「주소 · 컴포넌트.칸」 꼴'),
    미니맵자리: z.string().describe('미니맵 점 색을 읽을 주소와 칸 — 「주소 · 컴포넌트.칸」 꼴'),
  }),
  expected: null,
});

const 바닥원 = defineCase({
  tcId: 'CGP-FN-680',
  name: '식물을 심으면 식물 바닥 원이 심은 1P 의 색이다',
  platforms: ['windows'],
  precondition: ['루미 1P 로 첫 맵에 들어가 있다'],
  held: '보류 — 이름표 · 미니맵 점 · 식물 바닥 원의 색을 읽는 칸을 모른다(해 본 것: 20261130004458647-빠진칸살펴보기.json · 고양이 색 번호 0 만 읽히고 이름표에 그림 색 칸이 없음 1번)',
  params: 색칸,
  expected: z.object({ 주황: z.string().describe('주황으로 읽히는 색 값') }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-025',
  name: '루미 1P 판 — 색 · 오라 · 혼자 하는 판',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [악마안됨, 함정키, 용감한기운, 일피색, 이름표미니맵, 바닥원],
});

test(procedure, async ({ game }) => {
  let 처음고양이: string | undefined;
  let 별꽃: 식물 | undefined;

  await test.cleanup('처음 고양이로 되돌리고 메인 메뉴로 돌아간다', async () => {
    await 고양이되돌리기(game, 처음고양이);
  });

  await test.case(악마안됨, async () => {
    await test.step('루미 1P 로 들어간 첫 맵을 준비한다', async () => {
      처음고양이 = await 지금고양이(game);
      await 판에들어가기(game, { 고양이: '루미', 식물들: ['아기별꽃', '쌍둥이 꽃', '불 꽃'] });
      await verify('루미 1P 로 첫 맵에 들어가 있다', await 고양이종류읽기(game), 'LumiData', { blocker: true });
    });
    await test.step('1인 판 고양이가 악마가 됐는지 읽는다', async () => {
      await verify('1인 판에 들어가면 고양이가 악마가 되지 않는다', await 악마고양이인가(game), false);
    });
  });

  await test.case(함정키, async () => {
    await test.step('조작 표에 없는 키를 눌러 함정 쿨타임을 읽는다', async () => {
      const 결과 = await 함정키찾기(game, 표밖키들);
      await verify('1인 판에서 조작 표에 없는 키를 누르면 함정이 놓이지 않는다', 결과.찾은.length, 0);
    });
  });

  await test.case(용감한기운, async ({ expected }) => {
    await test.step('루미 곁에 심을 아기별꽃을 준비한다', async () => {
      별꽃 = await 별꽃곁에심기(game);
    });
    await test.step('루미를 식물 7 안과 7 밖에 세우고 식물 피해 덤을 읽는다', async () => {
      if (별꽃 === undefined) throw new Error('아기별꽃이 심기지 않았습니다');
      const 안 = await 오라덤읽기(game, 별꽃, true);
      await 걸어가기(game, 7.8, 31.5, 8, 0.6);
      const 밖 = await 오라덤읽기(game, 별꽃, false);
      await verify('루미가 식물에서 7 안에 서 있다', 안.거리 <= 7, true);
      await verify('루미가 식물에서 7 밖에 서 있다', 밖.거리 > 7, true);
      await verify('7 밖에 있는 식물은 피해가 1배다', 1 + 밖.덤, 1);
      await verify('식물이 루미에게서 7 안에 있으면 피해가 1.2배가 된다', Math.round((1 + 안.덤) * 100) / 100, expected.안쪽배율);
    });
  });
  const 색읽기 = async (자리: string): Promise<string> => {
    const [주소, 칸] = 자리.split(' · ');
    return JSON.stringify(await game.get(주소 ?? '', 칸 ?? ''));
  };

  await test.case(일피색, async ({ params, expected }) => {
    await test.step('1P 고양이 이름표 색을 확인한다', async () => {
      await verify('1P 로 판에 들어가면 1P 번호 색이 주황이다', await 색읽기(params.색자리), expected.주황);
    });
  });

  await test.case(이름표미니맵, async ({ params }) => {
    await test.step('이름표와 미니맵 점 색을 견준다', async () => {
      await verify('판에 들어가면 플레이어 이름표와 미니맵 점이 같은 색이다', await 색읽기(params.이름표자리), await 색읽기(params.미니맵자리));
    });
  });

  await test.case(바닥원, async ({ params, expected }) => {
    await test.step('식물을 심고 바닥 원 색을 확인한다', async () => {
      await verify('식물을 심으면 식물 바닥 원이 심은 1P 의 색이다', await 색읽기(params.색자리), expected.주황);
    });
  });
});
