import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  길위에서심어보기,
  단계카드까지,
  미리보기닫기,
  새튜토리얼에들어가기,
  심기준비카드띄우기,
  울타리밖으로걸어가기,
  카드넘기고과제시작까지,
  카드단계읽기,
} from './helpers/case-tutorial.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 공격카드 = defineCase({
  tcId: 'CGP-FN-692',
  name: '튜토리얼 「공격」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「이동」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 울타리 = defineCase({
  tcId: 'CGP-FN-765',
  name: '튜토리얼 「공격」 과제가 시작되면 울타리가 켜져 고양이가 울타리 밖으로 나가지 못한다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「공격」 과제가 시작됐다'],
  params: null,
  expected: null,
});

const 폭탄카드 = defineCase({
  tcId: 'CGP-FN-693',
  name: '튜토리얼 「폭탄」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「공격」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 처치카드 = defineCase({
  tcId: 'CGP-FN-694',
  name: '튜토리얼 「처치」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「폭탄」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 고기줍기카드 = defineCase({
  tcId: 'CGP-FN-695',
  name: '튜토리얼 「고기 줍기」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「처치」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 식물심기카드 = defineCase({
  tcId: 'CGP-FN-696',
  name: '튜토리얼 「식물 심기」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「고기 줍기」 과제를 끝냈다'],
  params: null,
  expected: null,
});

const 길위심기 = defineCase({
  tcId: 'CGP-FN-767',
  name: '튜토리얼에서 길 위에서 X 를 누르면 「이 곳에는 설치할 수 없습니다」가 뜨고 식물이 심기지 않는다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 심기」 과제가 시작됐다'],
  params: null,
  expected: null,
});

const 심기준비카드 = defineCase({
  tcId: 'CGP-FN-697',
  name: '튜토리얼 「심기 준비」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「식물 심기」 단계에 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-035',
  name: '튜토리얼 2 — 공격부터 심기 준비까지 안내 카드',
  platforms: ['windows'],
  precondition: [],
  cases: [공격카드, 울타리, 폭탄카드, 처치카드, 고기줍기카드, 식물심기카드, 길위심기, 심기준비카드],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(공격카드, async () => {
    await test.step('튜토리얼 「이동」 과제를 끝내는 것을 준비한다', async () => {
      await 새튜토리얼에들어가기(game);
      await 단계카드까지(game, 'AttackDevil');
      await verify('튜토리얼 「이동」 과제를 끝냈다', await 화면.과제이름(), 'AttackDevil', { blocker: true });
    });
    await test.step('「공격」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '공격');
      const 카드 = await verify('튜토리얼 「공격」 안내 카드가 보인다', 읽음.제목, '공격');
      const 과제 = await verify('튜토리얼 「공격」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「공격」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「공격」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(울타리, async () => {
    await test.step('튜토리얼 「공격」 과제를 시작하는 것을 준비한다', async () => {
      await 카드넘기고과제시작까지(화면);
    });
    await test.step('「공격」 과제 동안 울타리 밖으로 걸어간다', async () => {
      const 걸음 = await 울타리밖으로걸어가기(game);
      const 켜짐 = await verify('튜토리얼 「공격」 과제에서 울타리가 켜져 있다', await 화면.울타리켜졌나(), true);
      const 북쪽 = await verify('고양이가 북쪽 울타리 밖으로 나가지 못한다', 걸음.북쪽안, true);
      const 서쪽 = await verify('고양이가 서쪽 울타리 밖으로 나가지 못한다', 걸음.서쪽안, true);
      await verify('튜토리얼 「공격」 과제가 시작되면 울타리가 켜져 고양이가 울타리 밖으로 나가지 못한다', 켜짐 && 북쪽 && 서쪽, true);
    });
  });

  await test.case(폭탄카드, async () => {
    await test.step('튜토리얼 「공격」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'BombDevil');
    });
    await test.step('「폭탄」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '폭탄');
      const 카드 = await verify('튜토리얼 「폭탄」 안내 카드가 보인다', 읽음.제목, '폭탄');
      const 과제 = await verify('튜토리얼 「폭탄」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「폭탄」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「폭탄」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(처치카드, async () => {
    await test.step('튜토리얼 「폭탄」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'KillDevil');
    });
    await test.step('「처치」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '처치');
      const 카드 = await verify('튜토리얼 「처치」 안내 카드가 보인다', 읽음.제목, '처치');
      const 과제 = await verify('튜토리얼 「처치」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「처치」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「처치」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(고기줍기카드, async () => {
    await test.step('튜토리얼 「처치」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'PickUpMeat');
    });
    await test.step('「고기 줍기」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '고기 줍기');
      const 카드 = await verify('튜토리얼 「고기 줍기」 안내 카드가 보인다', 읽음.제목, '고기 줍기');
      const 과제 = await verify('튜토리얼 「고기 줍기」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「고기 줍기」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「고기 줍기」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(식물심기카드, async () => {
    await test.step('튜토리얼 「고기 줍기」 과제를 끝내는 것을 준비한다', async () => {
      await 단계카드까지(game, 'PlantSeed');
    });
    await test.step('「식물 심기」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '식물 심기');
      const 카드 = await verify('튜토리얼 「식물 심기」 안내 카드가 보인다', 읽음.제목, '식물 심기');
      const 과제 = await verify('튜토리얼 「식물 심기」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「식물 심기」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「식물 심기」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(길위심기, async () => {
    await test.step('튜토리얼 「식물 심기」 과제를 시작하는 것을 준비한다', async () => {
      await 카드넘기고과제시작까지(화면);
    });
    await test.step('튜토리얼 길 위에서 X 를 누른다', async () => {
      const 결과 = await 길위에서심어보기(game, 화면);
      const 안내 = await verify('길 위에서 「이 곳에는 설치할 수 없습니다」가 뜬다', 결과.안내글, '이 곳에는 설치할 수 없습니다');
      const 안심김 = await verify('길 위에서 X 를 눌러도 심긴 식물이 늘지 않는다', 결과.심긴수변화, 0);
      await verify('튜토리얼에서 길 위에서 X 를 누르면 「이 곳에는 설치할 수 없습니다」가 뜨고 식물이 심기지 않는다', 안내 && 안심김, true);
    });
  });

  await test.case(심기준비카드, async () => {
    await test.step('튜토리얼 「심기 준비」 카드를 띄우는 것을 준비한다', async () => {
      await 심기준비카드띄우기(game, 화면, '심기 준비');
    });
    await test.step('「심기 준비」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '심기 준비');
      const 카드 = await verify('튜토리얼 「심기 준비」 안내 카드가 보인다', 읽음.제목, '심기 준비');
      const 과제 = await verify('튜토리얼 「심기 준비」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「심기 준비」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「심기 준비」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });
});
