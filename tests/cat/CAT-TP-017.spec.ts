import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  C를누르고먹은고기글읽기,
  미리보기가닫힐때까지,
  미리보기가뜰때까지,
  식물에닿기,
  악마한대치기,
  자리로가서바라보기,
  카드를넘기고바뀐이름읽기,
  카드열고심기,
} from './helpers/plant-flow.helper.js';
import { 위치, 장면이름 } from './helpers/move.helper.js';
import { 눈사람남은악마치우기 } from './helpers/observe.helper.js';
import { 고른캐릭터데이터, 캐릭터로들어가기 } from './helpers/table.helper.js';
import { 멈춤창 } from './pages/pause.page.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 심기자리: [number, number] = [13, 30];

async function 열린멈춤창닫기(game: Parameters<typeof 위치>[0]): Promise<void> {
  const 창 = 멈춤창.붙기(game);
  if (await 창.열렸나()) await 창.취소키로닫기();
}

const 키입력 = defineCase({
  tcId: 'CAT-FN-CHAR-016',
  name: '소심한 눈사람 판 X 키 입력 시 심기 카드 미리보기가 노출된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전 · 캣피'],
  params: null,
  expected: null,
});

const 캣피치기 = defineCase({
  tcId: 'CAT-FN-CHAR-001',
  name: '캣피로 Z 키 1회 입력 시 악마 체력이 10 줄어든다',
  platforms: ['windows'],
  precondition: ['캣피 · 악마에 붙은 상태'],
  params: null,
  expected: null,
});

const 캣피먹이기 = defineCase({
  tcId: 'CAT-FN-CHAR-014',
  name: '캣피로 C 키 0.6초 입력 시 먹은 고기가 "0/10"으로 표시된다',
  platforms: ['windows'],
  precondition: ['캣피 · 막 심은 레벨 1 불 꽃에 닿은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-017',
  name: '소심한 눈사람에서 캣피로 키를 눌러 보고 악마를 치고 불 꽃을 먹인다',
  platforms: ['windows'],
  precondition: [],
  cases: [키입력, 캣피치기, 캣피먹이기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판에 캣피로 진입', async () => {
    await 캐릭터로들어가기(game, 'CatfyData', '소심한 눈사람', 'BossRoom3');
  });

  await test.case(키입력, async () => {
    await test.step('X 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('소심한 눈사람 판이 노출된다', await 장면이름(game), 'BossRoom3', { blocker: true });
      await verify('캣피 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'CatfyData', { blocker: true });
      await verify('웨이브가 "0/6" 으로 표시된다', await 판.웨이브글(), '0/6', { blocker: true });
      await game.key('X');
      await verify('심기 카드 미리보기가 노출된다', await 미리보기가뜰때까지(game), true);
    });
    await test.step('심기 카드 연 채 E 키 입력', async () => {
      await verify('심기 카드가 열린 상태로 표시된다', await 미리보기가뜰때까지(game, 3), true, { blocker: true });
      await verify('미리보기 식물이 다음 카드 식물로 변경된다', await 카드를넘기고바뀐이름읽기(game), 'Mushroom_Level_1_Preview(Clone)');
    });
    await test.step('심기 카드 연 채 F 키 입력', async () => {
      await verify('넘긴 심기 카드가 열린 상태로 표시된다', await 미리보기가뜰때까지(game, 3), true, { blocker: true });
      await game.key('F');
      await verify('심기 카드 미리보기가 닫힌다', await 미리보기가닫힐때까지(game), true);
    });
    await test.step('→ 키 입력', async () => {
      await 열린멈춤창닫기(game);
      const 앞 = await 위치(game);
      await game.key('RightArrow', { duration: 0.5 });
      const 뒤 = await 위치(game);
      await verify('고양이 위치가 오른쪽으로 변경된다', 뒤[0] > 앞[0], true);
    });
    await test.step('Esc 키 입력', async () => {
      await game.key('Escape', { duration: 0.15 });
      await verify('[멈춤] 창이 노출된다', await 멈춤창.지금(game).then(() => true, () => false), true);
    });
  });

  await test.case(캣피치기, async () => {
    await test.step('[멈춤] 창 닫기', async () => {
      const 창 = await 멈춤창.지금(game);
      await verify('[멈춤] 창이 닫힌 상태로 표시된다', await 창.취소키로닫기(), true, { blocker: true });
    });
    await test.step('캣피로 Z 키 1회 입력', async () => {
      await verify('캣피 캐릭터 데이터가 표시된다', await 고른캐릭터데이터(game), 'CatfyData', { blocker: true });
      const 값 = await 악마한대치기(game);
      await verify('악마 체력이 10 줄어든다', 값.준피해, 10);
    });
  });

  await test.case(캣피먹이기, async () => {
    await test.step('남은 악마 치우기', async () => {
      await 눈사람남은악마치우기(game);
    });
    await test.step('빈 땅에 불 꽃 심기', async () => {
      await verify('캣피 캐릭터 데이터가 다시 표시된다', await 고른캐릭터데이터(game), 'CatfyData', { blocker: true });
      await verify('빈 땅 앞에 선다', await 자리로가서바라보기(game, 심기자리, 'RightArrow'), true, { blocker: true });
      const 값 = await 카드열고심기(game);
      await verify('불 꽃이 심긴 상태로 표시된다', 값.식물뒤 - 값.식물앞, 1, { blocker: true });
    });
    await test.step('불 꽃에 닿기', async () => {
      await verify('막 심은 불 꽃에 닿은 상태가 된다', await 식물에닿기(game), true, { blocker: true });
    });
    await test.step('캣피로 C 키 0.6초 입력', async () => {
      await verify('먹은 고기가 "0/10"으로 표시된다', await C를누르고먹은고기글읽기(game), '0/10');
    });
  });
});
