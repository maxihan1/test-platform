import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 미니맵플레이어아이콘그림들, 이름표와미니맵색이같나 } from './helpers/menu.helper.js';
import { 이피고기수, 이피기절이풀릴때까지, 이피에게폭탄던져기절보기, 일피를이피옆에세우기, 일피폭탄쿨이풀릴때까지 } from './helpers/duo.helper.js';
import { 무적켜기 } from './helpers/game-call.helper.js';
import { 읽을길없음 } from './helpers/held.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 여기심기 } from './helpers/plant.helper.js';
import { 둘이판들어가기, 캐릭터선택화면이될때까지 } from './helpers/select.helper.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';
import { 참가창 } from './pages/join.page.js';

const 참가안내 = defineCase({
  tcId: 'CAT-FN-MENU-011',
  name: '참가 창에 패드 연결 시 컨트롤러 버튼 그림이 노출된다',
  platforms: ['windows-switch'],
  precondition: ['"함께 할 친구를 모아 주세요" 창 노출 상태'],
  params: null,
  expected: null,
});

const 참가하기 = defineCase({
  tcId: 'CAT-FN-MENU-012',
  name: '키보드 Q + E 동시 입력 시 첫째 자리에 "참가 완료"가 표시된다',
  platforms: ['windows-switch'],
  precondition: ['"함께 할 친구를 모아 주세요" 창 0 / 2 상태'],
  params: null,
  expected: null,
});

const 출발하기 = defineCase({
  tcId: 'CAT-FN-MENU-013',
  name: '참가 완료 후 안내 영역 진입 시 "1P : 출발!" 안내가 노출된다',
  platforms: ['windows-switch'],
  precondition: ['키보드 1P · 패드 2P 참가 완료 상태'],
  params: null,
  expected: null,
});

const 판번호색 = defineCase({
  tcId: 'CAT-FN-MULTI-001',
  name: '2인 판 진입 시 미니맵 1P 아이콘이 주황색 그림으로 표시된다',
  platforms: ['windows-switch'],
  precondition: ['2인 나눔 플레이 판 진입 상태'],
  params: null,
  expected: null,
});

const 바닥원색 = defineCase({
  tcId: 'CAT-FN-MULTI-004',
  name: '2인 판 1P 식물 심기 시 식물 바닥 원이 1P 이름표와 같은 색으로 표시된다',
  platforms: ['windows-switch'],
  precondition: ['2인 나눔 플레이 판 진입 상태'],
  held: '보류 — 1P 바닥 원 색과 1P 이름표 색을 비교할 색 칸이 없음. 이름표 SlotIcon 은 그림 Icon_1P · 색 [1, 1, 1, 1] 이고 바닥 원은 1P · 2P 공통 재질이라 플레이어 색이 없음 (해 본 것: `20261204113212421-둘이판들어가기.json` · 2인으로 소심한 눈사람 들어가기 1번(들어감) · `20261204113220203-여기심기.json` · 1P 심기 1번(도우미가 고양이 둘 중 하나를 선택하지 못해 중단) 뒤 X 로 1P 심기 미리보기 열기 · 다른 칸: 미리보기 PlantRange · ColRange 의 DecalProjector 재질 M_StingRangeVisual · 이름표 PlayerNameUI.m_Slot · SlotIcon 그림과 색 · 행동 뒤 결과: 해당 없음(색 표시라 행동 뒤 변경되는 값이 없음) · 같은 순간 계산: 1P 고양이 GraphicsHandler.colorIndex 와 2P colorIndex 가 둘 다 0 이라 플레이어 색을 가르지 못함 · 다른 장면: 해당 없음(2인 바닥 원은 2인 스테이지에만 나옴))',
  params: null,
  expected: null,
});

const 이피기절 = defineCase({
  tcId: 'CAT-FN-CHAR-010',
  name: '2인 판 1P 가 2P 쪽으로 Q 키 입력 시 2P 고양이가 기절 상태로 변경된다',
  platforms: ['windows-switch'],
  precondition: ['2인 판 · 2P 가 1P 앞 폭탄 거리 안'],
  params: null,
  expected: null,
});

const 이피고기 = defineCase({
  tcId: 'CAT-FN-CHAR-011',
  name: '2인 판 2P 가 1P 폭탄에 기절 시 2P 고기가 줄어든다',
  platforms: ['windows-switch'],
  precondition: ['2인 판 · 2P 고기 1 이상'],
  params: null,
  expected: null,
});

const 이름표색 = defineCase({
  tcId: 'CAT-FN-MULTI-002',
  name: '미니맵 진입 시 미니맵의 1P 표시가 1P 이름표와 같은 색으로 표시된다',
  platforms: ['windows-switch'],
  precondition: ['2인 나눔 플레이 판 진입 상태'],
  held: '보류 — 이름표 색을 읽을 칸이 없음. 2인 스테이지에서 미니맵 1P 아이콘은 그림 T_IconM_player_Orange_GUI · 2P 는 T_IconM_player_Sky_GUI 이지만 이름표 SlotIcon 은 그림 Icon_1P · Icon_2P 에 색이 둘 다 [1, 1, 1, 1] 이라 같은 색인지 비교할 값이 없음 (해 본 것: `20261204113212421-둘이판들어가기.json` · 2인으로 소심한 눈사람 들어가기 1번(들어감) · 다른 칸: PlayerNameUI.m_Slot · SlotIconSprites · 고양이 MinimapWorldObject.minimapIcon(1P · 2P 모두 미리 정한 Sky) · GraphicsHandler.colorIndex(둘 다 0) · 행동 뒤 결과: 해당 없음(색 표시라 행동 뒤 변경되는 값이 없음) · 같은 순간 계산: 미니맵 아이콘 자리 AppliedMapPosition 과 고양이 자리를 같이 읽어 아이콘 주인을 맞춤(1P 는 Orange · 2P 는 Sky) — 이름표에 색 값이 없어 비교 못 함 · 다른 장면: 해당 없음(2인 표시는 2인 스테이지에만 나옴))',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-005',
  name: '키보드와 switch 패드로 2P 를 참가시켜 판에 들어가 번호 색을 보고 1P 가 2P 에게 폭탄을 던진다',
  platforms: ['windows-switch'],
  precondition: [],
  cases: [참가안내, 참가하기, 출발하기, 판번호색, 이피기절, 이피고기, 바닥원색, 이름표색],
});

test(procedure, async ({ game }) => {
  await test.cleanup('게임을 다시 켜 메인 메뉴 한 사람 상태로 되돌리기', async () => {
    await game.restart();
  });

  await test.step('참가 창 열기', async () => {
    if ((await 장면이름(game)) !== 'MainMenu') await game.restart();
    await 참가창.열기(game);
  });

  await test.case(참가안내, async () => {
    const 창 = await 참가창.지금(game);
    await test.step('참가 창에 패드 연결', async () => {
      await verify('"함께 할 친구를 모아 주세요" 창이 떠 있다', await 참가창.지금(game).then(() => true, () => false), true, { blocker: true });
      await verify('Switch 패드가 연결된다', (await game.pad()).type, 'switch', { blocker: true });
      await verify('컨트롤러 버튼 그림이 노출된다', await 창.패드버튼그림보이나(), true);
      await verify('컨트롤러 참가 안내가 노출된다', await 창.컨트롤러안내글(), '사용할 컨트롤러에서 동시에 눌러 참가');
      await verify('키보드 Q + E 그림이 노출된다', await 창.키보드그림글(), 'Q + E');
      await verify('키보드 참가 안내가 노출된다', await 창.키보드안내글(), '키보드에서 동시에 눌러 참가');
    });
  });

  await test.case(참가하기, async () => {
    const 창 = await 참가창.지금(game);
    await test.step('키보드 Q + E 동시 입력', async () => {
      await verify('참가 수가 "0 / 2" 인 상태다', await 창.참가수글이될때까지('0 / 2'), true, { blocker: true });
      await 창.키보드로참가();
      await verify('첫째 자리에 "참가 완료"가 표시된다', await 창.참가완료가뜰때까지(1), true);
    });
    await test.step('패드 L + R 버튼 동시 입력', async () => {
      await 창.패드로참가();
      await verify('둘째 자리에 "참가 완료"가 표시된다', await 창.참가완료가뜰때까지(2), true);
    });
  });

  await test.case(출발하기, async () => {
    const 창 = await 참가창.지금(game);
    await test.step('참가 완료 후 안내 영역 진입', async () => {
      await verify('첫째 자리와 둘째 자리에 "참가 완료"가 표시된다', (await 창.참가완료글들()).join(' · '), '참가 완료 · 참가 완료', { blocker: true });
      await 창.출발안내가뜨나();
      await verify('"1P : 출발!" 안내가 노출된다', await 창.출발안내글(), '1P : 출발!');
    });
    await test.step('1P Enter 키 입력', async () => {
      await 창.일피로출발();
      await verify('[캐릭터 선택] 화면으로 이동한다', await 캐릭터선택화면이될때까지(game), true, { blocker: true });
      const 화면 = await 캐릭터선택화면.지금(game);
      await verify('캐릭터 선택 자리가 2개 표시된다', await 화면.자리수(), 2);
    });
  });

  await test.case(판번호색, async () => {
    await test.step('2인 판 진입', async () => {
      const 화면 = await 캐릭터선택화면.지금(game);
      await verify('[캐릭터 선택] 화면에 자리가 2개 있다', await 화면.자리수(), 2, { blocker: true });
      await verify('2인으로 소심한 눈사람 판이 열린다', await 둘이판들어가기(game, '소심한 눈사람'), 'BossRoom3', { blocker: true });
      const 그림들 = await 미니맵플레이어아이콘그림들(game);
      await verify('미니맵 1P 아이콘이 주황색 그림으로 표시된다', 그림들[0], 'T_IconM_player_Orange_GUI');
      await verify('미니맵 2P 아이콘이 하늘색 그림으로 표시된다', 그림들[1], 'T_IconM_player_Sky_GUI');
    });
  });

  await test.case(이피기절, async () => {
    await test.step('세계수 무적 · 1P 를 2P 옆으로 이동', async () => {
      await 무적켜기(game);
      await verify('미니맵에 플레이어 아이콘이 2개 표시된다', (await 미니맵플레이어아이콘그림들(game)).length, 2, { blocker: true });
      await verify('2P 가 1P 폭탄 거리 안에 표시된다', (await 일피를이피옆에세우기(game)) <= 5, true, { blocker: true });
    });
    await test.step('1P 가 2P 쪽으로 Q 키 입력', async () => {
      await verify('2P 고양이가 기절 상태로 변경된다', await 이피에게폭탄던져기절보기(game), true);
    });
  });

  await test.case(이피고기, async () => {
    await test.step('2P 가 1P 폭탄에 기절', async () => {
      const 앞 = await 이피고기수(game);
      await verify('2P 고기가 1 이상으로 표시된다', 앞 >= 1, true, { blocker: true });
      await verify('1P 폭탄을 다시 던질 수 있는 상태다', await 일피폭탄쿨이풀릴때까지(game), true, { blocker: true });
      await verify('2P 기절이 풀린 상태다', await 이피기절이풀릴때까지(game), true, { blocker: true });
      await verify('2P 가 1P 폭탄 거리 안에 표시된다', (await 일피를이피옆에세우기(game)) <= 5, true, { blocker: true });
      await verify('2P 고양이가 1P 폭탄에 기절한다', await 이피에게폭탄던져기절보기(game), true, { blocker: true });
      await verify('2P 고기가 줄어든다', (await 이피고기수(game)) < 앞, true);
    });
  });

  await test.case(바닥원색, async () => {
    await test.step('1P 식물 심기', async () => {
      await verify('미니맵에 플레이어 아이콘이 2개 표시된다', (await 미니맵플레이어아이콘그림들(game)).length, 2, { blocker: true });
      await 여기심기(game);
      await verify('식물 바닥 원이 1P 이름표와 같은 색으로 표시된다', await 읽을길없음(game, '식물 바닥 원 색과 1P 이름표 색'), true);
    });
  });

  await test.case(이름표색, async () => {
    await test.step('미니맵 진입', async () => {
      await verify('미니맵에 플레이어 아이콘이 2개 표시된다', (await 미니맵플레이어아이콘그림들(game)).length, 2, { blocker: true });
      await verify('미니맵의 1P 표시가 1P 이름표와 같은 색으로 표시된다', await 이름표와미니맵색이같나(game, 1), true);
      await verify('미니맵의 2P 표시가 2P 이름표와 같은 색으로 표시된다', await 이름표와미니맵색이같나(game, 2), true);
    });
  });
});
