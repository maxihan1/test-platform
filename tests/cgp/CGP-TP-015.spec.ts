import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다시판에들어가기 } from './helpers/case-stage.helper.js';
import { 지금장면, 튜토리얼에들어가기, 판에들어가기 } from './helpers/flow.helper.js';
import { 일시정지창 } from './pages/pause.page.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 조작안내 = defineCase({
  tcId: 'CGP-FN-763',
  name: '스테이지에서 Esc 를 누르면 스테이지 일시정지 창 아래에 조작 안내 「이동」 · 「Enter 선택」 · 「Esc 취소」가 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다', '튜토리얼에 들어가 있다'],
  params: null,
  expected: z.object({
    안내: z.string().describe('일시정지 창 아래 조작 안내').default('이동 · Enter 선택 · Esc 취소'),
  }),
});

const 게임가이드 = defineCase({
  tcId: 'CGP-FN-735',
  name: '튜토리얼 일시정지 창에서 「게임 가이드」를 열면 메인 메뉴의 게임 가이드와 같은 일곱 장이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼 일시정지 창이 떠 있다', '첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: z.object({
    장들: z.string().describe('게임 가이드 일곱 장').default('게임 목표와 규칙 · 세계수를 지켜요 · 기본 조작 · 폭탄 던지기 · 식물 상태 보기 · 화면 보기 · 식물 · 나눔 플레이 경쟁'),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-015',
  name: '스테이지 · 튜토리얼 일시정지 창 — 조작 안내와 게임 가이드',
  platforms: ['windows'],
  precondition: [],
  cases: [조작안내, 게임가이드],
});

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);
  const 일시 = new 일시정지창(game);

  await test.cleanup('정리할 것이 없다', async () => undefined);

  await test.case(조작안내, async ({ expected }) => {
    await test.step('첫 맵 스테이지를 연다', async () => {
      await 다시판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('스테이지 일시정지 창 아래 조작 안내를 확인한다', async () => {
      const 글 = await 판.일시정지열기().then((창) => 창.조작안내글들().then((글들) => 글들.join(' · ')), () => '');
      await verify('스테이지 일시정지 창 아래에 조작 안내 「이동」 · 「Enter 선택」 · 「Esc 취소」가 보인다', 글, expected.안내);
    });
    await test.step('튜토리얼에 들어간다', async () => {
      const 튜토리얼 = await 튜토리얼에들어가기(game);
      await verify('튜토리얼에 들어가 있다', await 튜토리얼.열렸나(10_000), true, { blocker: true });
    });
    await test.step('튜토리얼 일시정지 창 아래 조작 안내를 확인한다', async () => {
      await 일시.열기().catch(() => undefined);
      const 글 = await 일시.조작안내글들().then((글들) => 글들.join(' · '), () => '');
      await verify('튜토리얼 일시정지 창 아래에도 조작 안내 「이동」 · 「Enter 선택」 · 「Esc 취소」가 보인다', 글, expected.안내);
    });
  });

  await test.case(게임가이드, async ({ expected }) => {
    await test.step('튜토리얼 일시정지 창을 열어 둔다', async () => {
      if (!(await 일시.떴나(1_000))) {
        if ((await 지금장면(game)) !== 'Tutorial') await 튜토리얼에들어가기(game);
        await 일시.열기();
      }
    });
    await test.step('튜토리얼 일시정지 창의 게임 가이드 목차를 확인한다', async () => {
      const 가이드 = await 일시.게임가이드열기().then((창) => 창, () => undefined);
      const 글 = 가이드 === undefined ? '' : (await 가이드.목차글들().catch(() => [])).join(' · ');
      await verify('메인 메뉴의 게임 가이드와 같은 일곱 장이 보인다', 글, expected.장들);
      await 가이드?.닫기().catch(() => undefined);
    });
    await test.step('첫 맵 스테이지를 다시 연다', async () => {
      await 판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('스테이지 일시정지 창의 게임 가이드 목차를 확인한다', async () => {
      const 가이드 = await 판.일시정지열기().then((창) => 창.게임가이드열기(), () => undefined);
      const 글 = 가이드 === undefined ? '' : (await 가이드.목차글들().catch(() => [])).join(' · ');
      await verify('스테이지 일시정지 창의 「게임 가이드」에도 메인 메뉴의 게임 가이드와 같은 일곱 장이 보인다', 글, expected.장들);
    });
  });
});
