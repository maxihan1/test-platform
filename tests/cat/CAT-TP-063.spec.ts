import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { C를누르고먹은고기글읽기, 레벨3까지키워고기다쓰기, 자리로가서바라보기 } from './helpers/plant-flow.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 심기자리: [number, number] = [13, 30];

const 고기없이먹이기 = defineCase({
  tcId: 'CAT-FN-PLANT-003',
  name: '고기 0 상태에서 C 키 0.6초 입력 시 먹은 고기가 "0/15"로 표시된다',
  platforms: ['windows'],
  precondition: ['레벨 3 식물 옆 · 고기 0'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-063',
  name: '소심한 눈사람에서 루미로 불 꽃을 레벨 3 까지 키워 고기를 다 쓴 뒤 먹여 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [고기없이먹이기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판에 루미로 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
  });

  await test.case(고기없이먹이기, async () => {
    await test.step('빈 땅 앞으로 이동 후 불 꽃 키우기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('소심한 눈사람 판이 노출된다', await 장면이름(game), 'BossRoom3', { blocker: true });
      await verify('빈 땅 앞에 선다', await 자리로가서바라보기(game, 심기자리, 'RightArrow'), true, { blocker: true });
      const 값 = await 레벨3까지키워고기다쓰기(game);
      await verify('불 꽃 레벨이 3 으로 표시된다', 값.레벨, 3, { blocker: true });
      await verify('고기가 0 인 상태로 표시된다', await 판.고기글(), '0', { blocker: true });
    });
    await test.step('고기 0 상태에서 C 키 0.6초 입력', async () => {
      await verify('먹은 고기가 "0/15"로 표시된다', await C를누르고먹은고기글읽기(game), '0/15');
    });
  });
});
