import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 빠르게두번심기, 자리로가서바라보기 } from './helpers/plant-flow.helper.js';
import { 눈사람남은악마치우기 } from './helpers/observe.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 심기자리: [number, number] = [13, 30];

const 두번누르기 = defineCase({
  tcId: 'CAT-FN-PLANT-002',
  name: '심기 카드 연 채 X 키 빠르게 두 번 입력 시 불 꽃이 1개만 생긴다',
  platforms: ['windows'],
  precondition: ['루미 · 고기 10 이상 · 빈 땅'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-061',
  name: '소심한 눈사람 웨이브 전에 루미로 빈 땅에서 심기 카드의 X 키를 빠르게 두 번 눌러 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [두번누르기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
    await 눈사람남은악마치우기(game);
  });

  await test.case(두번누르기, async () => {
    await test.step('빈 땅 앞으로 이동', async () => {
      const 판 = await 판화면.지금(game);
      await verify('고기가 10 이상인 상태로 표시된다', Number(await 판.고기글()) >= 10, true, { blocker: true });
      await verify('빈 땅 앞에 선다', await 자리로가서바라보기(game, 심기자리, 'RightArrow'), true, { blocker: true });
    });
    await test.step('심기 카드 연 채 X 키 빠르게 두 번 입력', async () => {
      await verify('불 꽃이 1개만 생긴다', await 빠르게두번심기(game), 1);
    });
  });
});
