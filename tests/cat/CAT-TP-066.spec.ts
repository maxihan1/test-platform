import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 세계수체력, 튜토리얼결과제목, 튜토리얼행동까지 } from './helpers/combat.helper.js';
import { 튜토리얼쫓아지키기 } from './helpers/defend.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';

const 승리 = defineCase({
  tcId: 'CAT-FN-STAGE-001',
  name: '튜토리얼 마지막 웨이브 악마 모두 처치 시 결과 창 제목이 "승 리"로 표시된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 마지막 웨이브 · 세계수 체력 남음'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-066',
  name: '튜토리얼 마지막 웨이브를 지켜 이긴다',
  platforms: ['windows'],
  precondition: [],
  cases: [승리],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('튜토리얼 마지막 웨이브 단계까지 진입', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
    const 메뉴 = await 메인메뉴화면.열기(game);
    await 메뉴.튜토리얼누르기();
    await 튜토리얼행동까지(game, 'DefendLumikantle', 420);
  });

  await test.case(승리, async () => {
    await test.step('튜토리얼 마지막 웨이브 시작까지 진행', async () => {
      await 튜토리얼행동까지(game, 'DefendLumikantle');
      await verify('세계수 체력이 남아 표시된다', (await 세계수체력(game)) > 0, true, { blocker: true });
    });
    await test.step('마지막 웨이브 악마 모두 처치', async () => {
      await 튜토리얼쫓아지키기(game, 110);
      await verify('결과 창 제목이 "승 리"로 표시된다', await 튜토리얼결과제목(game), '승 리');
    });
  });
});
