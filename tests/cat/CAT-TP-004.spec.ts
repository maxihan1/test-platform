import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 참가창뒤로 } from './helpers/menu.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';
import { 참가창 } from './pages/join.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 인원수선택창 } from './pages/player-count.page.js';

const 인원수버튼 = defineCase({
  tcId: 'CAT-FN-MENU-004',
  name: '[빠른시작] 버튼 선택 후 [인원수 선택] 팝업 진입 시 [1P] · [2P] · [3P] · [4P] 버튼이 노출된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['메인 메뉴 화면'],
  params: null,
  expected: null,
});

const 참가창안내 = defineCase({
  tcId: 'CAT-FN-MENU-010',
  name: '"함께 할 친구를 모아 주세요" 창 진입 시 참가 대기 자리가 2개 표시된다',
  platforms: ['windows'],
  precondition: ['[인원수 선택] 팝업 노출 상태'],
  params: null,
  expected: null,
});

const 인원수고르기 = defineCase({
  tcId: 'CAT-FN-MENU-005',
  name: '[2P] 버튼 선택 시 "함께 할 친구를 모아 주세요" 창이 노출된다',
  platforms: ['windows'],
  precondition: ['[인원수 선택] 팝업 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-004',
  name: '빠른시작으로 인원수를 고르는 창을 열어 2P 참가 창을 봤다가 1P 로 캐릭터 선택에 들어간다',
  platforms: ['windows'],
  precondition: [],
  cases: [인원수버튼, 참가창안내, 인원수고르기],
});

test(procedure, async ({ game }) => {
  const 메뉴 = 메인메뉴화면.지금(game);

  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메인 메뉴 화면 준비', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
  });

  await test.case(인원수버튼, async () => {
    await test.step('[빠른시작] 버튼 선택 후 [인원수 선택] 팝업 진입', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
      await 메뉴.빠른시작누르기();
      await verify('[인원수 선택] 팝업이 떠 있다', await 인원수선택창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 창 = await 인원수선택창.지금(game);
      const 글들 = (await 창.버튼글들()).map((글) => `[${글}]`).join(' · ');
      await verify('[1P] · [2P] · [3P] · [4P] 버튼이 노출된다', 글들, '[1P] · [2P] · [3P] · [4P]');
    });
  });

  await test.case(참가창안내, async () => {
    await test.step('"함께 할 친구를 모아 주세요" 창 진입', async () => {
      await verify('[인원수 선택] 팝업이 떠 있다', await 인원수선택창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 팝업 = await 인원수선택창.지금(game);
      await 팝업.누르기(2);
      await verify('"함께 할 친구를 모아 주세요" 창이 떠 있다', await 참가창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 창 = await 참가창.지금(game);
      await verify('참가 대기 자리가 2개 표시된다', await 창.눌러서참가자리수(), 2);
      await verify('"0 / 2" 참가 수가 표시된다', await 창.참가수글이될때까지('0 / 2'), true);
      await verify('Esc "뒤로" 안내가 노출된다', await 창.뒤로안내글(), 'Esc 뒤로');
    });
  });

  await test.case(인원수고르기, async () => {
    await test.step('참가 창 닫기', async () => {
      await 참가창뒤로(game);
    });
    await test.step('[2P] 버튼 선택', async () => {
      await verify('[인원수 선택] 팝업이 떠 있다', await 인원수선택창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 팝업 = await 인원수선택창.지금(game);
      await 팝업.누르기(2);
      await verify('"함께 할 친구를 모아 주세요" 창이 노출된다', await 참가창.지금(game).then(() => true, () => false), true);
    });
    await test.step('참가 창 다시 닫기', async () => {
      await 참가창뒤로(game);
    });
    await test.step('[1P] 버튼 선택', async () => {
      const 팝업 = await 인원수선택창.지금(game);
      await 팝업.누르기(1);
      await verify('"로딩 중" 팝업이 노출된다', await 메뉴.로딩팝업이뜨나(), true);
      await verify('[캐릭터 선택] 화면으로 이동한다', await 캐릭터선택화면.지금(game).then(() => true, () => false), true);
    });
  });
});
