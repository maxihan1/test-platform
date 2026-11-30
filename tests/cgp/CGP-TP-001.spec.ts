import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 글읽기, 로딩보기, 로딩보며첫맵들어가기, 메뉴정리 } from './helpers/case-menu.helper.js';
import { 메인메뉴로 } from './helpers/flow.helper.js';
import { 로딩창 } from './pages/loading.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';

const 메뉴버튼 = defineCase({
  tcId: 'CGP-FN-706',
  name: '메인 메뉴를 열면 「빠른시작」 · 「튜토리얼」 · 「환경설정」 · 「게임종료」 버튼과 게임 가이드 「Q」 버튼이 보인다',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  params: null,
  expected: null,
});

const 판번호 = defineCase({
  tcId: 'CGP-FN-707',
  name: '메인 메뉴를 열면 왼쪽 아래에 게임 판 번호 「v2.1.3」이 보인다',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  params: null,
  expected: null,
});

const 조작안내 = defineCase({
  tcId: 'CGP-FN-709',
  name: '메인 메뉴를 열면 아래에 조작 안내 「이동」 · 「Enter 선택」 · 「Esc 취소」가 보인다',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  params: null,
  expected: null,
});

const 버튼반응 = defineCase({
  tcId: 'CGP-FN-708',
  name: '메인 메뉴에서 「빠른시작」을 누르면 「인원수 선택」 창이 뜬다',
  platforms: ['windows'],
  precondition: ['메인 메뉴에 있다'],
  params: null,
  expected: null,
});

const 로딩 = defineCase({
  tcId: 'CGP-FN-759',
  name: '「튜토리얼」을 눌러 장면이 바뀌면 그동안 「로딩 중」 창이 보인다',
  platforms: ['windows'],
  precondition: ['메인 메뉴에 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-001',
  name: '메인 메뉴 — 화면과 버튼 반응',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [메뉴버튼, 판번호, 조작안내, 버튼반응, 로딩],
});

test(procedure, async ({ game }) => {
  const 메뉴 = new 메인메뉴화면(game);
  const 로딩화면 = new 로딩창(game);

  await test.cleanup('열려 있는 창을 닫고 메인 메뉴로 돌아간다', async () => {
    await 메뉴정리(game);
  });

  await test.case(메뉴버튼, async () => {
    await test.step('메인 메뉴를 준비한다', async () => {
      await 메인메뉴로(game);
      await verify('메인 메뉴가 열려 있다', await 메뉴.메인메뉴인가(), true, { blocker: true });
    });
    await test.step('메인 메뉴의 버튼을 확인한다', async () => {
      const 빠른시작 = await verify('「빠른시작」 버튼이 보인다', await 글읽기(() => 메뉴.버튼글읽기('빠른시작')), '빠른시작');
      const 튜토리얼 = await verify('「튜토리얼」 버튼이 보인다', await 글읽기(() => 메뉴.버튼글읽기('튜토리얼')), '튜토리얼');
      const 환경설정 = await verify('「환경설정」 버튼이 보인다', await 글읽기(() => 메뉴.버튼글읽기('환경설정')), '환경설정');
      const 게임종료 = await verify('「게임종료」 버튼이 보인다', await 글읽기(() => 메뉴.버튼글읽기('게임종료')), '게임종료');
      const 가이드 = await verify('게임 가이드 「Q」 버튼이 보인다', await 글읽기(() => 메뉴.Q글읽기()), 'Q');
      await verify(
        '메인 메뉴를 열면 「빠른시작」 · 「튜토리얼」 · 「환경설정」 · 「게임종료」 버튼과 게임 가이드 「Q」 버튼이 보인다',
        빠른시작 && 튜토리얼 && 환경설정 && 게임종료 && 가이드,
        true,
      );
    });
  });

  await test.case(판번호, async () => {
    await test.step('메인 메뉴 왼쪽 아래 판 번호를 확인한다', async () => {
      await 메뉴.열기();
      await verify('메인 메뉴를 열면 왼쪽 아래에 게임 판 번호 「v2.1.3」이 보인다', await 글읽기(() => 메뉴.판번호읽기()), 'v2.1.3');
    });
  });

  await test.case(조작안내, async () => {
    await test.step('메인 메뉴 아래 조작 안내를 확인한다', async () => {
      await 메뉴.열기();
      const 글들 = await 메뉴.조작안내글들읽기().catch(() => ['(읽지 못함)', '(읽지 못함)', '(읽지 못함)']);
      const 이동 = await verify('「이동」 안내가 보인다', 글들[0], '이동');
      const 선택 = await verify('「Enter 선택」 안내가 보인다', 글들[1], 'Enter 선택');
      const 취소 = await verify('「Esc 취소」 안내가 보인다', 글들[2], 'Esc 취소');
      await verify('메인 메뉴를 열면 아래에 조작 안내 「이동」 · 「Enter 선택」 · 「Esc 취소」가 보인다', 이동 && 선택 && 취소, true);
    });
  });

  await test.case(버튼반응, async () => {
    await test.step('메인 메뉴에서 「빠른시작」을 누른다', async () => {
      await 메뉴.열기();
      const 인원창 = await 메뉴.빠른시작누르기().catch(() => undefined);
      await verify('메인 메뉴에서 「빠른시작」을 누르면 「인원수 선택」 창이 뜬다', 인원창 !== undefined, true);
      if (인원창 !== undefined) await 인원창.Esc로닫기();
    });
    await test.step('메인 메뉴에서 「환경설정」을 누른다', async () => {
      const 설정창 = await 메뉴.환경설정누르기().catch(() => undefined);
      await verify('메인 메뉴 위에 「환경설정」 창이 뜬다', 설정창 !== undefined, true);
      if (설정창 !== undefined) await 설정창.닫기();
    });
    await test.step('메인 메뉴에서 「Q」를 누른다', async () => {
      const 가이드창 = await 메뉴.Q누르기().catch(() => undefined);
      await verify('메인 메뉴 위에 게임 가이드 창이 뜬다', 가이드창 !== undefined, true);
      if (가이드창 !== undefined) await 가이드창.Esc로닫기();
    });
    await test.step('메인 메뉴에서 「튜토리얼」을 누른다', async () => {
      await 메뉴.튜토리얼누르기();
      const 장면 = await 메뉴.장면이바뀔때까지(40_000).catch(() => '바뀌지 않음');
      await verify('메인 메뉴에서 튜토리얼 장면으로 간다', 장면, 'Tutorial');
    });
  });

  await test.case(로딩, async () => {
    await test.step('로딩 창을 볼 메인 메뉴를 준비한다', async () => {
      await 메인메뉴로(game);
      await 메뉴.열기();
    });
    await test.step('「튜토리얼」을 눌러 장면이 바뀌는 동안 화면을 확인한다', async () => {
      await 메뉴.튜토리얼누르기();
      const 본것 = await 로딩보기(로딩화면);
      await 메뉴.장면이바뀔때까지(40_000).catch(() => undefined);
      const 떴나 = await verify('로딩 창이 보인다', 본것.떴나, true);
      const 글 = await verify('로딩 창의 글이 「로딩 중」이다', 본것.글, '로딩 중');
      await verify('「튜토리얼」을 눌러 장면이 바뀌면 그동안 「로딩 중」 창이 보인다', 떴나 && 글, true);
    });
    await test.step('첫 맵에 들어갈 메인 메뉴를 준비한다', async () => {
      await 메인메뉴로(game);
      await 메뉴.열기();
    });
    await test.step('빠른 시작으로 첫 맵에 들어가는 동안 화면을 확인한다', async () => {
      const 본것 = await 로딩보며첫맵들어가기(game);
      const 떴나 = await verify('첫 맵으로 장면이 바뀌는 동안 로딩 창이 보인다', 본것.떴나, true);
      const 글 = await verify('첫 맵으로 장면이 바뀌는 동안 로딩 창의 글이 「로딩 중」이다', 본것.글, '로딩 중');
      await verify('첫 맵으로 장면이 바뀌는 동안 「로딩 중」 창이 보인다', 떴나 && 글, true);
    });
  });
});
