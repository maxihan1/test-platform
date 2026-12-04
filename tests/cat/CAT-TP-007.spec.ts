import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 미니맵내표시가뜰때까지, 미니맵악마표시가뜰때까지 } from './helpers/stage-flow.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 남은시간이될때까지, 멈추고남은시간 } from './helpers/stage.helper.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 멈춤창 } from './pages/pause.page.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 멈춤창열림 = defineCase({
  tcId: 'CAT-FN-STAGE-015',
  name: '메리 크리스마스 판 중 Esc 키 입력 시 [돌아가기] · [게임 가이드] · [환경설정] · [로비] · [메인메뉴] 버튼이 노출된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 웨이브 전'],
  params: null,
  expected: null,
});

const 멈춤시간 = defineCase({
  tcId: 'CAT-FN-STAGE-014',
  name: '메리 크리스마스 판 남은 시간 10s 에서 Esc 키 입력 시 3초 뒤 남은 시간이 10s 로 표시된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 웨이브 전 남은 시간 10s'],
  params: null,
  expected: null,
});

const 웨이브표시 = defineCase({
  tcId: 'CAT-FN-STAGE-011',
  name: '메리 크리스마스 판 웨이브 0/6 표시 진입 시 남은 악마 수가 "00" 으로 표시된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 웨이브 0/6'],
  params: null,
  expected: null,
});

const 몰려오는웨이브 = defineCase({
  tcId: 'CAT-FN-STAGE-012',
  name: '메리 크리스마스 판 악마가 몰려오는 웨이브 진입 시 웨이브 표시가 빨간색으로 표시된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 웨이브 1/6 진행 상태'],
  params: null,
  expected: null,
});

const 미니맵표시 = defineCase({
  tcId: 'CAT-FN-STAGE-013',
  name: '메리 크리스마스 판 미니맵 진입 시 미니맵에 내 표시가 노출된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 웨이브 1/6 진행 상태'],
  params: null,
  expected: null,
});

const 멈춤창나가기 = defineCase({
  tcId: 'CAT-FN-STAGE-016',
  name: '메리 크리스마스 판 [멈춤] 창에서 [돌아가기] 버튼 선택 시 [멈춤] 창이 닫힌다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 [멈춤] 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-007',
  name: '메리 크리스마스 판에서 멈춤 창을 열었다 닫고 첫 웨이브의 웨이브 표시와 미니맵을 본 뒤 멈춤 창으로 나간다',
  platforms: ['windows'],
  precondition: [],
  cases: [멈춤창열림, 멈춤시간, 웨이브표시, 몰려오는웨이브, 미니맵표시, 멈춤창나가기],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메리 크리스마스 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '메리 크리스마스' });
  });

  await test.case(멈춤창열림, async () => {
    await test.step('판 중 Esc 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 전 판 화면이 노출된다', (await 판.웨이브글()).startsWith('0/'), true, { blocker: true });
      const 창 = await 판.멈춤창열기();
      const 버튼들: string[] = [];
      for (const 이름 of ['돌아가기', '게임가이드', '환경설정', '로비', '메인메뉴'] as const) 버튼들.push(`[${await 창.버튼글(이름)}]`);
      await verify('[돌아가기] · [게임 가이드] · [환경설정] · [로비] · [메인메뉴] 버튼이 노출된다', 버튼들.join(' · '), '[돌아가기] · [게임 가이드] · [환경설정] · [로비] · [메인메뉴]');
      await verify('"Enter 선택 · Esc 취소" 안내가 노출된다', await 창.안내글(), 'Enter 선택 · Esc 취소');
    });
  });

  await test.case(멈춤시간, async () => {
    await test.step('[멈춤] 창 Esc 로 닫기', async () => {
      const 창 = await 멈춤창.지금(game);
      await verify('[멈춤] 창이 닫힌다', await 창.취소키로닫기(), true, { blocker: true });
    });
    await test.step('남은 시간 10s 에서 Esc 키 입력', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 전 판 화면이 노출된다', (await 판.웨이브글()).startsWith('0/'), true, { blocker: true });
      await verify('남은 시간이 10s 로 표시된다', await 남은시간이될때까지(game, '10s', 20), '10s', { blocker: true });
      await verify('3초 뒤 남은 시간이 10s 로 표시된다', await 멈추고남은시간(game, 3), '10s');
      await verify('[멈춤] 창이 노출된다', await 멈춤창.지금(game).then(() => true, () => false), true);
    });
  });

  await test.case(웨이브표시, async () => {
    await test.step('[멈춤] 창 닫고 웨이브 화면 복귀', async () => {
      const 창 = await 멈춤창.지금(game);
      await 창.취소키로닫기();
    });
    await test.step('웨이브 0/6 표시 진입', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 0/6 이 표시된다', await 판.웨이브글(), '0/6', { blocker: true });
      await verify('남은 악마 수가 "00" 으로 표시된다', await 판.남은악마글(), '00');
    });
    await test.step('웨이브 1/6 시작까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 1 이 시작된다', await 판.웨이브가바뀔때까지('0/6', 40), true, { blocker: true });
      await verify('웨이브 표시가 "1/6" 으로 표시된다', await 판.웨이브글(), '1/6');
      await verify('남은 악마 수가 1 이상으로 표시된다', Number(await 판.남은악마글()) >= 1, true);
    });
  });

  await test.case(몰려오는웨이브, async () => {
    await test.step('악마가 몰려오는 웨이브 진입', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 1/6 이 표시된다', await 판.웨이브글(), '1/6', { blocker: true });
      await verify('웨이브 표시가 빨간색으로 표시된다', await 판.몰려오는중이될때까지(30), true);
    });
  });

  await test.case(미니맵표시, async () => {
    await test.step('미니맵 진입', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 1/6 이 표시된다', await 판.웨이브글(), '1/6', { blocker: true });
      await verify('미니맵에 내 표시가 노출된다', await 미니맵내표시가뜰때까지(game), true);
      await verify('미니맵에 악마 표시가 노출된다', await 미니맵악마표시가뜰때까지(game), true);
    });
  });

  await test.case(멈춤창나가기, async () => {
    await test.step('[멈춤] 창 열기', async () => {
      const 판 = await 판화면.지금(game);
      await 판.멈춤창열기();
    });
    await test.step('[돌아가기] 버튼 선택', async () => {
      const 창 = await 멈춤창.지금(game);
      await verify('[멈춤] 창이 떠 있다', await 창.열렸나(), true, { blocker: true });
      await verify('[멈춤] 창이 닫힌다', await 창.돌아가기누르기(), true);
    });
    await test.step('[멈춤] 창 다시 열기', async () => {
      const 판 = await 판화면.지금(game);
      await 판.멈춤창열기();
    });
    await test.step('[멈춤] 창에서 Esc 키 입력', async () => {
      const 창 = await 멈춤창.지금(game);
      await verify('[멈춤] 창이 떠 있다', await 창.열렸나(), true, { blocker: true });
      await verify('Esc 키 입력 뒤 [멈춤] 창이 닫힌다', await 창.취소키로닫기(), true);
    });
    await test.step('[멈춤] 창 한 번 더 열기', async () => {
      const 판 = await 판화면.지금(game);
      await 판.멈춤창열기();
    });
    await test.step('[로비] 버튼 선택', async () => {
      const 창 = await 멈춤창.지금(game);
      await verify('[멈춤] 창이 떠 있다', await 창.열렸나(), true, { blocker: true });
      await 창.누르기('로비');
      await verify('묻는 창 없이 [캐릭터 선택] 화면으로 이동한다', await 캐릭터선택화면.지금(game).then(() => true, () => false), true);
    });
    await test.step('메리 크리스마스 판 다시 진입 후 [멈춤] 창 열기', async () => {
      await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '메리 크리스마스' });
      const 판 = await 판화면.지금(game);
      await 판.멈춤창열기();
    });
    await test.step('[메인메뉴] 버튼 선택', async () => {
      const 창 = await 멈춤창.지금(game);
      await verify('[멈춤] 창이 떠 있다', await 창.열렸나(), true, { blocker: true });
      await 창.누르기('메인메뉴');
      await verify('메인 메뉴 화면으로 이동한다', await 메인메뉴화면.지금(game).돌아왔나(60_000), true);
    });
  });
});
