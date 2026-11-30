import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 고양이수치, 고양이되돌리기, 고양이수치얻기, 지금고양이 } from './helpers/case-menu.helper.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';

const 한대피해 = defineCase({
  tcId: 'CGP-FN-746',
  name: 'Z 를 한 번 누르면 루미의 공격 피해가 20 이다',
  platforms: ['windows'],
  precondition: ['캐릭터 선택 화면이 열려 있다'],
  elements: ['object:Player'],
  params: null,
  expected: z.object({
    루미피해: z.number().describe('루미로 Z 를 한 대 칠 때 피해').default(20),
    캣피피해: z.number().describe('캣피로 Z 를 한 대 칠 때 피해').default(10),
    보보피해: z.number().describe('보보로 Z 를 한 대 칠 때 피해').default(60),
  }),
});

const 보보쾅 = defineCase({
  tcId: 'CGP-FN-745',
  name: 'Z 를 누르면 보보의 공격 피해가 루미보다 크다',
  platforms: ['windows'],
  precondition: ['캐릭터 선택 화면이 열려 있다'],
  elements: ['object:Player'],
  params: null,
  expected: null,
});

const 걷는빠르기 = defineCase({
  tcId: 'CGP-FN-748',
  name: '고양이마다 걸어 보면 걷기 속도가 캣피 8 · 루미 6 · 보보 4 다',
  platforms: ['windows'],
  precondition: ['캐릭터 선택 화면이 열려 있다'],
  elements: ['object:Player'],
  params: null,
  expected: z.object({
    캣피걷기: z.number().describe('캣피가 걷는 빠르기').default(8),
    루미걷기: z.number().describe('루미가 걷는 빠르기').default(6),
    보보걷기: z.number().describe('보보가 걷는 빠르기').default(4),
  }),
});

const 달리는빠르기 = defineCase({
  tcId: 'CGP-FN-749',
  name: 'Space 를 같이 눌러 달리면 달리기 속도가 보보 7 · 루미 9 · 캣피 11 로 걷기보다 빠르다',
  platforms: ['windows'],
  precondition: ['캐릭터 선택 화면이 열려 있다'],
  elements: ['object:Player'],
  params: null,
  expected: z.object({
    보보달리기: z.number().describe('보보가 달리는 빠르기').default(7),
    루미달리기: z.number().describe('루미가 달리는 빠르기').default(9),
    캣피달리기: z.number().describe('캣피가 달리는 빠르기').default(11),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-024',
  name: '고양이 셋 — 피해 · 속도 비교',
  platforms: ['windows'],
  precondition: ['게임이 켜져 메인 메뉴에 있다'],
  cases: [한대피해, 보보쾅, 걷는빠르기, 달리는빠르기],
});

test(procedure, async ({ game }) => {
  const 화면 = new 캐릭터선택화면(game);
  const 잰것 = new Map<string, 고양이수치>();
  let 처음고양이: string | undefined;

  await test.cleanup('캐릭터 선택 화면에서 처음 고양이로 되돌리고 메인 메뉴로 돌아간다', async () => {
    await 고양이되돌리기(game, 처음고양이);
  });

  await test.case(한대피해, async ({ expected }) => {
    await test.step('메인 메뉴에서 캐릭터 선택 화면으로 이동한다', async () => {
      처음고양이 = await 지금고양이(game);
      await verify('캐릭터 선택 화면이 열려 있다', await 화면.장면읽기(), 'CharSelectLocal', { blocker: true });
    });
    await test.step('루미로 스테이지에 들어가 Z 공격 피해를 측정한다', async () => {
      const 루미 = await 고양이수치얻기(game, 잰것, '루미', true);
      await verify('루미의 공격 피해가 20 이다', 루미.Z피해, expected.루미피해);
    });
    await test.step('캣피로 스테이지에 들어가 Z 공격 피해를 측정한다', async () => {
      const 캣피 = await 고양이수치얻기(game, 잰것, '캣피', true);
      await verify('캣피의 공격 피해가 10 이다', 캣피.Z피해, expected.캣피피해);
    });
    await test.step('보보로 스테이지에 들어가 Z 공격 피해를 측정한다', async () => {
      const 보보 = await 고양이수치얻기(game, 잰것, '보보', true);
      await verify('보보의 공격 피해가 60 이다', 보보.Z피해, expected.보보피해);
    });
  });

  await test.case(보보쾅, async () => {
    await test.step('보보와 루미의 Z 공격 피해를 비교한다', async () => {
      const 보보 = await 고양이수치얻기(game, 잰것, '보보', true);
      const 루미 = await 고양이수치얻기(game, 잰것, '루미', true);
      await verify('보보의 공격 피해가 루미보다 크다', (보보.Z피해 ?? 0) > (루미.Z피해 ?? 0), true);
    });
  });

  await test.case(걷는빠르기, async ({ expected }) => {
    await test.step('고양이마다 걷기 속도를 측정한다', async () => {
      const 캣피 = await 고양이수치얻기(game, 잰것, '캣피', false);
      const 루미 = await 고양이수치얻기(game, 잰것, '루미', false);
      const 보보 = await 고양이수치얻기(game, 잰것, '보보', false);
      const 캣피걷기 = await verify('캣피의 걷기 속도가 8 이다', 캣피.걷기, expected.캣피걷기);
      const 루미걷기 = await verify('루미의 걷기 속도가 6 이다', 루미.걷기, expected.루미걷기);
      const 보보걷기 = await verify('보보의 걷기 속도가 4 다', 보보.걷기, expected.보보걷기);
      await verify('걷기 속도가 캣피 8 · 루미 6 · 보보 4 다', 캣피걷기 && 루미걷기 && 보보걷기, true);
    });
  });

  await test.case(달리는빠르기, async ({ expected }) => {
    await test.step('고양이마다 달리기 속도를 측정한다', async () => {
      const 캣피 = await 고양이수치얻기(game, 잰것, '캣피', false);
      const 루미 = await 고양이수치얻기(game, 잰것, '루미', false);
      const 보보 = await 고양이수치얻기(game, 잰것, '보보', false);
      const 보보달리기 = await verify('보보의 달리기 속도가 7 이다', 보보.달리기, expected.보보달리기);
      const 루미달리기 = await verify('루미의 달리기 속도가 9 다', 루미.달리기, expected.루미달리기);
      const 캣피달리기 = await verify('캣피의 달리기 속도가 11 이다', 캣피.달리기, expected.캣피달리기);
      const 보보빠름 = await verify('보보는 달리기가 걷기보다 빠르다', 보보.달리기 > 보보.걷기, true);
      const 루미빠름 = await verify('루미는 달리기가 걷기보다 빠르다', 루미.달리기 > 루미.걷기, true);
      const 캣피빠름 = await verify('캣피는 달리기가 걷기보다 빠르다', 캣피.달리기 > 캣피.걷기, true);
      await verify(
        '달리기 속도가 보보 7 · 루미 9 · 캣피 11 로 걷기보다 빠르다',
        보보달리기 && 루미달리기 && 캣피달리기 && 보보빠름 && 루미빠름 && 캣피빠름,
        true,
      );
    });
  });
});
