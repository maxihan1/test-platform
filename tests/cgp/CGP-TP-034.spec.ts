import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 새튜토리얼에들어가기, 카드단계읽기, 미리보기닫기 } from './helpers/case-tutorial.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 세계수카드 = defineCase({
  tcId: 'CGP-FN-684',
  name: '튜토리얼 「세계수」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼에 막 들어갔다'],
  params: null,
  expected: null,
});

const 출현지점카드 = defineCase({
  tcId: 'CGP-FN-685',
  name: '튜토리얼 「악마 출현 지점」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 「세계수」 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 세계수체력카드 = defineCase({
  tcId: 'CGP-FN-686',
  name: '튜토리얼 「세계수 체력」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 웨이브카드 = defineCase({
  tcId: 'CGP-FN-687',
  name: '튜토리얼 「웨이브」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 미니맵카드 = defineCase({
  tcId: 'CGP-FN-688',
  name: '튜토리얼 「미니맵」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 고기안내카드 = defineCase({
  tcId: 'CGP-FN-689',
  name: '튜토리얼 「고기 안내」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 처치한악마카드 = defineCase({
  tcId: 'CGP-FN-690',
  name: '튜토리얼 「처치한 악마」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

const 이동카드 = defineCase({
  tcId: 'CGP-FN-691',
  name: '튜토리얼 「이동」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 앞 단계를 넘겼다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-034',
  name: '튜토리얼 1 — 세계수부터 이동까지 안내 카드',
  platforms: ['windows'],
  precondition: [],
  cases: [세계수카드, 출현지점카드, 세계수체력카드, 웨이브카드, 미니맵카드, 고기안내카드, 처치한악마카드, 이동카드],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(세계수카드, async () => {
    await test.step('튜토리얼에 새로 들어가는 것을 준비한다', async () => {
      await 새튜토리얼에들어가기(game);
      await verify('튜토리얼에 막 들어갔다', await 화면.열렸나(), true, { blocker: true });
    });
    await test.step('「세계수」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '세계수');
      const 카드 = await verify('튜토리얼 「세계수」 안내 카드가 보인다', 읽음.제목, '세계수');
      const 과제 = await verify('튜토리얼 「세계수」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「세계수」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「세계수」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(출현지점카드, async () => {
    await test.step('「악마 출현 지점」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「악마 출현 지점」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '악마 출현 지점');
      const 카드 = await verify('튜토리얼 「악마 출현 지점」 안내 카드가 보인다', 읽음.제목, '악마 출현 지점');
      const 과제 = await verify('튜토리얼 「악마 출현 지점」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「악마 출현 지점」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「악마 출현 지점」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(세계수체력카드, async () => {
    await test.step('「세계수 체력」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「세계수 체력」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '세계수 체력');
      const 카드 = await verify('튜토리얼 「세계수 체력」 안내 카드가 보인다', 읽음.제목, '세계수 체력');
      const 과제 = await verify('튜토리얼 「세계수 체력」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「세계수 체력」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「세계수 체력」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(웨이브카드, async () => {
    await test.step('「웨이브」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「웨이브」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '웨이브');
      const 카드 = await verify('튜토리얼 「웨이브」 안내 카드가 보인다', 읽음.제목, '웨이브');
      const 과제 = await verify('튜토리얼 「웨이브」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「웨이브」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「웨이브」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(미니맵카드, async () => {
    await test.step('「미니맵」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「미니맵」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '미니맵');
      const 카드 = await verify('튜토리얼 「미니맵」 안내 카드가 보인다', 읽음.제목, '미니맵');
      const 과제 = await verify('튜토리얼 「미니맵」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「미니맵」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「미니맵」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(고기안내카드, async () => {
    await test.step('「고기 안내」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「고기 안내」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '고기 안내');
      const 카드 = await verify('튜토리얼 「고기 안내」 안내 카드가 보인다', 읽음.제목, '고기 안내');
      const 과제 = await verify('튜토리얼 「고기 안내」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「고기 안내」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「고기 안내」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(처치한악마카드, async () => {
    await test.step('「처치한 악마」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「처치한 악마」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '처치한 악마');
      const 카드 = await verify('튜토리얼 「처치한 악마」 안내 카드가 보인다', 읽음.제목, '처치한 악마');
      const 과제 = await verify('튜토리얼 「처치한 악마」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「처치한 악마」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「처치한 악마」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });

  await test.case(이동카드, async () => {
    await test.step('「이동」 카드로 넘기는 것을 준비한다', async () => {
      await 화면.카드넘기고바뀔때까지();
    });
    await test.step('「이동」 단계 카드를 확인한다', async () => {
      const 읽음 = await 카드단계읽기(화면, '이동');
      const 카드 = await verify('튜토리얼 「이동」 안내 카드가 보인다', 읽음.제목, '이동');
      const 과제 = await verify('튜토리얼 「이동」 단계의 과제 글이 보인다', 읽음.과제글, true);
      const 키안내 = await verify('튜토리얼 「이동」 단계의 키 안내 글이 보인다', 읽음.키안내글, true);
      await verify('튜토리얼 「이동」 단계에 들어서면 그 단계의 안내 카드 · 과제 · 키 안내 글이 보인다', 카드 && 과제 && 키안내, true);
    });
  });
});
