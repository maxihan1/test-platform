import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  고기가생길때까지,
  단계카드까지,
  미리보기닫기,
  새튜토리얼에들어가기,
  식물체력과고기읽기,
  식물회수하고고기읽기,
  진행자값읽기,
  카드넘기고과제시작까지,
  카드단계읽기,
} from './helpers/case-tutorial.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 식물의공격카드 = defineCase({
  tcId: 'CGP-FN-698',
  name: '튜토리얼 「식물의 공격」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 심기」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 식물체력카드 = defineCase({
  tcId: 'CGP-FN-699',
  name: '튜토리얼 「식물 체력」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 식물체력값 = defineCase({
  tcId: 'CGP-FN-768',
  name: '튜토리얼 「식물 체력」 과제가 시작되면 식물 체력이 20% 로 깎이고 고기 4 를 받는다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 체력」 과제가 막 시작됐다'],
  elements: ['tutorial:TutorialDirector'],
  params: null,
  expected: z.object({
    깎인체력: z.number().describe('과제 시작 때 식물 체력 — 최대 체력에 대한 백분율').default(20),
    받는고기: z.number().describe('과제 시작 때 받는 고기').default(4),
  }),
});

const 식물성장카드 = defineCase({
  tcId: 'CGP-FN-700',
  name: '튜토리얼 「식물 성장」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 체력」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 식물성장고기 = defineCase({
  tcId: 'CGP-FN-769',
  name: '튜토리얼 「식물 성장」 과제가 시작되면 고기 55 를 받는다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 성장」 과제가 막 시작됐다'],
  elements: ['tutorial:TutorialDirector'],
  params: null,
  expected: z.object({
    받는고기: z.number().describe('식물 성장 과제에서 받는 고기').default(55),
  }),
});

const 식물회수카드 = defineCase({
  tcId: 'CGP-FN-701',
  name: '튜토리얼 「식물 회수」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 성장」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 고기지급카드 = defineCase({
  tcId: 'CGP-FN-702',
  name: '튜토리얼 「고기 지급」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 회수」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 고기지급값 = defineCase({
  tcId: 'CGP-FN-770',
  name: '튜토리얼 「고기 지급」 단계가 되면 고기 100 을 받는다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「고기 지급」 단계에 있다'],
  elements: ['tutorial:TutorialDirector'],
  params: null,
  expected: z.object({
    받는고기: z.number().describe('고기 지급 단계에서 받는 고기').default(100),
  }),
});

const 악마습격카드 = defineCase({
  tcId: 'CGP-FN-703',
  name: '튜토리얼 「악마의 습격」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「고기 지급」 단계를 넘겼다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-036',
  name: '튜토리얼 3 — 식물의 공격부터 악마의 습격까지',
  platforms: ['windows'],
  precondition: [],
  cases: [식물의공격카드, 식물체력카드, 식물체력값, 식물성장카드, 식물성장고기, 식물회수카드, 고기지급카드, 고기지급값, 악마습격카드],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);
  let 회수뒤고기 = NaN;

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(식물의공격카드, async () => {
    await test.step('튜토리얼 「식물 심기」 과제를 끝내는 것을 준비한다', async () => {
      await 새튜토리얼에들어가기(game);
      await 단계카드까지(game, 'PlantAutoAttack');
      await verify('튜토리얼 「식물 심기」 과제를 끝냈다', await 화면.과제이름(), 'PlantAutoAttack', { blocker: true });
    });
    await test.step('「식물의 공격」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '식물의 공격');
      const 카드 = await verify('튜토리얼 「식물의 공격」 안내 카드가 보인다', 읽음.제목, '식물의 공격');
      const 과제 = await verify('튜토리얼 「식물의 공격」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「식물의 공격」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「식물의 공격」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(식물체력카드, async () => {
    await test.step('튜토리얼 「식물의 공격」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'HealPlant');
    });
    await test.step('「식물 체력」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '식물 체력');
      const 카드 = await verify('튜토리얼 「식물 체력」 안내 카드가 보인다', 읽음.제목, '식물 체력');
      const 과제 = await verify('튜토리얼 「식물 체력」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「식물 체력」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「식물 체력」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(식물체력값, async ({ expected }) => {
    await test.step('튜토리얼 「식물 체력」 과제를 시작하는 것을 준비한다', async () => {
      await 카드넘기고과제시작까지(화면);
    });
    await test.step('「식물 체력」 과제 시작 때 식물 체력과 고기를 읽는다', async () => {
      const 읽음 = await 식물체력과고기읽기(화면);
      const 설정고기 = await verify.element('진행자의 치료 고기 값이 기대값과 같다', 'tutorial:TutorialDirector', await 진행자값읽기(game, 'm_HealMeat'), expected.받는고기);
      const 체력 = await verify('시작 때 식물 체력이 기대값과 같다', 읽음.체력퍼센트, expected.깎인체력);
      const 고기 = await verify('시작 때 받은 고기가 기대값과 같다', 읽음.고기, expected.받는고기);
      await verify('튜토리얼 「식물 체력」 과제가 시작되면 식물 체력이 20% 로 깎이고 고기 4 를 받는다', 설정고기 && 체력 && 고기, true);
    });
  });

  await test.case(식물성장카드, async () => {
    await test.step('튜토리얼 「식물 체력」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'UpgradePlant');
    });
    await test.step('「식물 성장」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '식물 성장');
      const 카드 = await verify('튜토리얼 「식물 성장」 안내 카드가 보인다', 읽음.제목, '식물 성장');
      const 과제 = await verify('튜토리얼 「식물 성장」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「식물 성장」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「식물 성장」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(식물성장고기, async ({ expected }) => {
    await test.step('튜토리얼 「식물 성장」 과제를 시작하는 것을 준비한다', async () => {
      await 카드넘기고과제시작까지(화면);
    });
    await test.step('「식물 성장」 과제에서 받은 고기를 읽는다', async () => {
      const 설정고기 = await verify.element('진행자의 성장 고기 값이 기대값과 같다', 'tutorial:TutorialDirector', await 진행자값읽기(game, 'm_UpgradeMeat'), expected.받는고기);
      const 고기 = await verify('성장 과제에서 받은 고기가 기대값과 같다', await 고기가생길때까지(화면), expected.받는고기);
      await verify('튜토리얼 「식물 성장」 과제가 시작되면 고기 55 를 받는다', 설정고기 && 고기, true);
    });
  });

  await test.case(식물회수카드, async () => {
    await test.step('튜토리얼 「식물 성장」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'DismantlePlant');
    });
    await test.step('「식물 회수」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '식물 회수');
      const 카드 = await verify('튜토리얼 「식물 회수」 안내 카드가 보인다', 읽음.제목, '식물 회수');
      const 과제 = await verify('튜토리얼 「식물 회수」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「식물 회수」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「식물 회수」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(고기지급카드, async () => {
    await test.step('튜토리얼 「식물 회수」 과제를 끝내는 것을 준비한다', async () => {
      await 카드넘기고과제시작까지(화면);
      회수뒤고기 = await 식물회수하고고기읽기(game);
    });
    await test.step('「고기 지급」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '고기 지급');
      const 카드 = await verify('튜토리얼 「고기 지급」 안내 카드가 보인다', 읽음.제목, '고기 지급');
      const 과제 = await verify('튜토리얼 「고기 지급」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「고기 지급」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「고기 지급」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(고기지급값, async ({ expected }) => {
    await test.step('「고기 지급」 단계에서 받은 고기를 읽는다', async () => {
      const 설정고기 = await verify.element('진행자의 마지막 고기 값이 기대값과 같다', 'tutorial:TutorialDirector', await 진행자값읽기(game, 'm_FinalMeat'), expected.받는고기);
      const 받음 = await verify('고기 지급 단계에서 받은 고기가 기대값과 같다', (await 화면.고기()) - 회수뒤고기, expected.받는고기);
      await verify('튜토리얼 「고기 지급」 단계가 되면 고기 100 을 받는다', 설정고기 && 받음, true);
    });
  });

  await test.case(악마습격카드, async () => {
    await test.step('「악마의 습격」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「악마의 습격」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '악마의 습격');
      const 카드 = await verify('튜토리얼 「악마의 습격」 안내 카드가 보인다', 읽음.제목, '악마의 습격');
      const 과제 = await verify('튜토리얼 「악마의 습격」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「악마의 습격」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「악마의 습격」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });
});
