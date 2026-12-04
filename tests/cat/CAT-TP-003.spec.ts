import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 가이드창닫기 } from './helpers/menu.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 게임가이드창 } from './pages/guide.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';

const 목차 = defineCase({
  tcId: 'CAT-FN-GUIDE-001',
  name: '메인 메뉴에서 Q 키 입력 시 목차에 "게임 목표와 규칙 · 조작법 · 폭탄 던지기 · 고기와 식물 키우기 · 화면 보기 · 식물 · 나눔 플레이 경쟁" 7개 장이 표시된다',
  platforms: ['windows'],
  precondition: ['메인 메뉴 화면'],
  params: null,
  expected: null,
});

const 아래안내 = defineCase({
  tcId: 'CAT-FN-GUIDE-003',
  name: '[게임 가이드] 창 진입 시 "이동 · 쪽 넘기기 · Enter 펼치기 · Esc 닫기" 안내가 노출된다',
  platforms: ['windows'],
  precondition: ['[게임 가이드] 창 노출 상태'],
  params: null,
  expected: null,
});

const 장펼치기 = defineCase({
  tcId: 'CAT-FN-GUIDE-002',
  name: '상단 첫째 탭 선택 시 [게임 목표와 규칙] 장이 펼쳐진다',
  platforms: ['windows'],
  precondition: ['[게임 가이드] 목차 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-003',
  name: '메인 메뉴에서 게임 가이드를 열어 목차와 안내를 보고 장을 펼쳤다 닫는다',
  platforms: ['windows'],
  precondition: [],
  cases: [목차, 아래안내, 장펼치기],
});

test(procedure, async ({ game }) => {
  const 메뉴 = 메인메뉴화면.지금(game);

  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메인 메뉴 화면 준비', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
  });

  await test.case(목차, async () => {
    await test.step('메인 메뉴에서 Q 키 입력', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
      await 메뉴.가이드열기키();
      await verify('[게임 가이드] 창이 떠 있다', await 게임가이드창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 창 = await 게임가이드창.지금(game);
      await verify(
        '목차에 "게임 목표와 규칙 · 조작법 · 폭탄 던지기 · 고기와 식물 키우기 · 화면 보기 · 식물 · 나눔 플레이 경쟁" 7개 장이 표시된다',
        await 창.목차글(),
        '게임 목표와 규칙 · 조작법 · 폭탄 던지기 · 고기와 식물 키우기 · 화면 보기 · 식물 · 나눔 플레이 경쟁',
      );
    });
  });

  await test.case(아래안내, async () => {
    await test.step('[게임 가이드] 창 진입', async () => {
      await verify('[게임 가이드] 창이 떠 있다', await 게임가이드창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 창 = await 게임가이드창.지금(game);
      await verify('"이동 · 쪽 넘기기 · Enter 펼치기 · Esc 닫기" 안내가 노출된다', await 창.아래안내글(), '이동 · 쪽 넘기기 · Enter 펼치기 · Esc 닫기');
    });
  });

  await test.case(장펼치기, async () => {
    const 창 = await 게임가이드창.지금(game);
    await test.step('상단 첫째 탭 선택', async () => {
      await verify('[게임 가이드] 목차가 노출된다', await 창.목차로돌아왔나(), true, { blocker: true });
      await 창.탭누르기(1);
      await verify('[게임 목표와 규칙] 장이 펼쳐진다', await 창.장이뜰때까지(1), true);
    });
    await test.step('장이 펼쳐진 상태에서 Esc 키 입력', async () => {
      await 창.목차로돌아가기();
      await verify('[게임 가이드] 목차로 돌아간다', await 창.목차로돌아왔나(), true);
    });
    await test.step('[게임 가이드] 창 닫기', async () => {
      await 가이드창닫기(game);
    });
  });
});
