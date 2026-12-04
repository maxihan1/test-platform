import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 멈춤창 } from './pages/pause.page.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 멈춤창버튼반응 = defineCase({
  tcId: 'CAT-UI-STAGE-001',
  name: '메리 크리스마스 판 [멈춤] 창 [게임 가이드] 버튼 선택 시 [게임 가이드] 창이 노출된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 [멈춤] 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-008',
  name: '메리 크리스마스 판 멈춤 창 버튼 반응',
  platforms: ['windows'],
  precondition: [],
  cases: [멈춤창버튼반응],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메리 크리스마스 판 진입 후 [멈춤] 창 열기', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '메리 크리스마스' });
    const 판 = await 판화면.지금(game);
    await 판.멈춤창열기();
  });

  await test.case(멈춤창버튼반응, async () => {
    const 창 = 멈춤창.붙기(game);
    await test.step('[게임 가이드] 버튼 선택', async () => {
      await verify('[멈춤] 창이 떠 있다', await 창.열릴때까지(), true, { blocker: true });
      await 창.누르기('게임가이드');
      await verify('[게임 가이드] 창이 노출된다', await 창.가이드창이뜰때까지(), true);
    });
    await test.step('판 안 [게임 가이드] 창 닫기', async () => {
      await 창.가이드창닫기();
    });
    await test.step('[환경설정] 버튼 선택', async () => {
      await 창.누르기('환경설정');
      await verify('[환경설정] 창이 노출된다', await 창.환경설정창이뜰때까지(), true);
    });
  });
});
