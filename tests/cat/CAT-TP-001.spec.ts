import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 가이드창닫기, 인원수창닫기, 환경설정창닫기 } from './helpers/menu.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 게임가이드창 } from './pages/guide.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 인원수선택창 } from './pages/player-count.page.js';
import { 환경설정창 } from './pages/setting.page.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 메뉴버튼 = defineCase({
  tcId: 'CAT-FN-MENU-001',
  name: '메인 메뉴 진입 시 [빠른시작] 버튼이 노출된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['메인 메뉴 화면'],
  params: null,
  expected: null,
});

const 아래안내 = defineCase({
  tcId: 'CAT-FN-MENU-002',
  name: '메인 메뉴 아래 안내 영역 진입 시 "이동 · Enter 선택 · Esc 취소" 안내가 노출된다',
  platforms: ['windows'],
  precondition: ['메인 메뉴 화면'],
  params: null,
  expected: null,
});

const 버튼열기 = defineCase({
  tcId: 'CAT-FN-MENU-003',
  name: '메인 메뉴 [빠른시작] 버튼 선택 시 [인원수 선택] 팝업이 노출된다',
  platforms: ['windows'],
  precondition: ['메인 메뉴 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-001',
  name: '메인 메뉴를 보고 메뉴 버튼을 하나씩 눌러 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [메뉴버튼, 아래안내, 버튼열기],
});

test(procedure, async ({ game }) => {
  const 메뉴 = 메인메뉴화면.지금(game);
  const 설정 = 환경설정창.지금(game);

  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메인 메뉴 화면 준비', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
  });

  await test.case(메뉴버튼, async () => {
    await test.step('메인 메뉴 진입', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
      await verify('[빠른시작] 버튼이 노출된다', await 메뉴.버튼보이나('빠른시작'), true);
      await verify('[튜토리얼] 버튼이 노출된다', await 메뉴.버튼보이나('튜토리얼'), true);
      await verify('[환경설정] 버튼이 노출된다', await 메뉴.버튼보이나('환경설정'), true);
      await verify('[게임종료] 버튼이 노출된다', await 메뉴.버튼보이나('게임종료'), true);
      await verify('"v2.1.3" 버전 문구가 노출된다', await 메뉴.버전글(), 'v2.1.3');
    });
  });

  await test.case(아래안내, async () => {
    await test.step('메인 메뉴 아래 안내 영역 진입', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
      await verify('"이동 · Enter 선택 · Esc 취소" 안내가 노출된다', await 메뉴.아래안내글(), '이동 · Enter 선택 · Esc 취소');
    });
  });

  await test.case(버튼열기, async () => {
    await test.step('[빠른시작] 버튼 선택', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
      await 메뉴.빠른시작누르기();
      await verify('[인원수 선택] 팝업이 노출된다', await 인원수선택창.지금(game).then(() => true, () => false), true);
    });
    await test.step('[인원수 선택] 팝업 닫기', async () => {
      await 인원수창닫기(game);
    });
    await test.step('[환경설정] 버튼 선택', async () => {
      await 메뉴.환경설정누르기();
      await verify('[환경설정] 창이 노출된다', await 설정.열릴때까지(), true);
    });
    await test.step('[환경설정] 창 닫기', async () => {
      await 환경설정창닫기(game);
    });
    await test.step('Q 키 입력', async () => {
      await 메뉴.가이드열기키();
      await verify('[게임 가이드] 창이 노출된다', await 게임가이드창.지금(game).then(() => true, () => false), true);
    });
    await test.step('[게임 가이드] 창 닫기', async () => {
      await 가이드창닫기(game);
    });
    await test.step('[튜토리얼] 버튼 선택', async () => {
      await 메뉴.튜토리얼누르기();
      await verify('튜토리얼 화면으로 이동한다', await 튜토리얼화면.지금(game).then(() => true, () => false), true);
    });
  });
});
