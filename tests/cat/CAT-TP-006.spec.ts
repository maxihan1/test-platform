import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  고르기창항목글,
  랭킹창닫기,
  랭킹탭이름들,
  빈식물칸수,
  식물고르기창닫기,
  식물칸이떴나,
  식물태그읽기,
  준비안내글읽기,
  캐릭터선택아래안내,
} from './helpers/menu.helper.js';
import { 식물셋고르기, 식물칸고르기 } from './helpers/select.helper.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';
import { 맵선택창 } from './pages/map-select.page.js';
import { 랭킹창 } from './pages/ranking.page.js';
import { 식물칸비우기, 식물칸커서처음으로 } from './helpers/game-call.helper.js';

const 아래안내 = defineCase({
  tcId: 'CAT-FN-SELECT-001',
  name: '[캐릭터 선택] 화면 진입 시 "Q E 캐릭터 선택 · 이동 · Tab 자세히 · Enter 선택 · Esc 취소" 안내가 노출된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['1인 [캐릭터 선택] 화면'],
  params: null,
  expected: null,
});

const 식물칸열기 = defineCase({
  tcId: 'CAT-FN-SELECT-002',
  name: '캐릭터에서 Enter 키 입력 시 "식물을 선택해 주세요." 안내가 노출된다',
  platforms: ['windows'],
  precondition: ['1인 [캐릭터 선택] 화면'],
  params: null,
  expected: null,
});

const 식물정보 = defineCase({
  tcId: 'CAT-FN-SELECT-004',
  name: '식물 칸에서 Enter 키 입력 시 불 꽃 태그가 "폭발 · 광역"으로 표시된다',
  platforms: ['windows'],
  precondition: ['식물 칸 선택 상태'],
  params: null,
  expected: null,
});

const 식물셋 = defineCase({
  tcId: 'CAT-FN-SELECT-003',
  name: '식물 칸 셋 채움 시 "Enter 준비" 안내가 노출된다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['식물 칸 셋 빈 상태'],
  params: null,
  expected: null,
});

const 맵랭킹 = defineCase({
  tcId: 'CAT-FN-SELECT-005',
  name: '소심한 눈사람에서 R 키 입력 시 [랭킹] 창 제목 아래 "소심한 눈사람"이 표시된다',
  platforms: ['windows'],
  precondition: ['[맵 선택] 창 노출 상태'],
  params: null,
  expected: null,
});

const 랭킹안내 = defineCase({
  tcId: 'CAT-FN-SELECT-006',
  name: '[랭킹] 창 진입 시 [1인] · [2인] · [3인] · [4인] · [내 기록] 탭이 노출된다',
  platforms: ['windows'],
  precondition: ['Steam 없이 실행한 게임'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-006',
  name: '1P 로 캐릭터와 식물 셋을 골라 맵 선택 창에서 랭킹을 연다',
  platforms: ['windows'],
  precondition: [],
  cases: [아래안내, 식물칸열기, 식물정보, 식물셋, 맵랭킹, 랭킹안내],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메인 메뉴 화면 준비', async () => {
    await game.restart();
    await game.waitFor('QuickStartBtn', { timeoutMs: 90_000 });
  });

  await test.step('[캐릭터 선택] 화면 준비', async () => {
    await 캐릭터선택화면.열기(game);
  });

  await test.case(아래안내, async () => {
    await test.step('[캐릭터 선택] 화면 진입', async () => {
      await verify('[캐릭터 선택] 화면이 노출된다', await 캐릭터선택화면.지금(game).then(() => true, () => false), true, { blocker: true });
      await verify(
        '"Q E 캐릭터 선택 · 이동 · Tab 자세히 · Enter 선택 · Esc 취소" 안내가 노출된다',
        await 캐릭터선택아래안내(game),
        'Q E 캐릭터 선택 · 이동 · Tab 자세히 · Enter 선택 · Esc 취소',
      );
    });
  });

  await test.case(식물칸열기, async () => {
    await test.step('캐릭터에서 Enter 키 입력', async () => {
      await verify('[캐릭터 선택] 화면이 노출된다', await 캐릭터선택화면.지금(game).then(() => true, () => false), true, { blocker: true });
      const 화면 = await 캐릭터선택화면.지금(game);
      await 화면.캐릭터정하기();
      await verify('식물 칸이 노출된다', await 식물칸이떴나(game), true, { blocker: true });
      await verify('"식물을 선택해 주세요." 안내가 노출된다', await 화면.식물안내글(), '식물을 선택해 주세요.');
      await verify('식물 칸이 3개 표시된다', await 화면.식물칸수(), 3);
    });
  });

  await test.case(식물정보, async () => {
    await test.step('식물 칸에서 Enter 키 입력', async () => {
      await verify('식물 칸이 노출된다', await 식물칸이떴나(game), true, { blocker: true });
      const 화면 = await 캐릭터선택화면.지금(game);
      await 식물칸고르기(game);
      await 화면.선택하기();
      await verify('식물 고르기 창이 노출된다', await 화면.고르기창열릴때까지(), true, { blocker: true });
      await verify('불 꽃 태그가 "폭발 · 광역"으로 표시된다', await 식물태그읽기(game, '불 꽃'), '폭발 · 광역');
      await verify('쌍둥이 꽃 태그가 "연사 · 단일"로 표시된다', await 식물태그읽기(game, '쌍둥이 꽃'), '연사 · 단일');
      await verify('눈 버섯 태그가 "감속 · 다중 타격"으로 표시된다', await 식물태그읽기(game, '눈 버섯'), '감속 · 다중 타격');
      await verify('독뿡이 태그가 "독 · 광역"으로 표시된다', await 식물태그읽기(game, '독뿡이'), '독 · 광역');
      await verify('아기별꽃 태그가 "저격 · 다중 타격"으로 표시된다', await 식물태그읽기(game, '아기별꽃'), '저격 · 다중 타격');
      await verify('"데미지 · 사거리 · 공격 속도" 항목이 노출된다', await 고르기창항목글(game), '데미지 · 사거리 · 공격 속도');
    });
  });

  await test.case(식물셋, async () => {
    await test.step('식물 고르기 창 닫기', async () => {
      await 식물고르기창닫기(game);
    });
    await test.step('식물 칸 셋 채움', async () => {
      await 식물칸비우기(game);
      await 식물칸커서처음으로(game);
      await verify('빈 식물 칸이 3개 표시된다', await 빈식물칸수(game), 3, { blocker: true });
      await 식물셋고르기(game, ['불 꽃', '눈 버섯', '독뿡이']);
      await verify('"Enter 준비" 안내가 노출된다', await 준비안내글읽기(game), 'Enter 준비');
    });
    await test.step('준비에서 Enter 키 입력', async () => {
      const 화면 = await 캐릭터선택화면.지금(game);
      await 화면.옮기기('아래');
      await 화면.선택하기();
      await verify('[맵 선택] 창이 노출된다', await 맵선택창.지금(game).then(() => true, () => false), true);
    });
  });

  await test.case(맵랭킹, async () => {
    await test.step('[맵 선택] 창에서 소심한 눈사람으로 이동', async () => {
      await verify('[맵 선택] 창이 노출된다', await 맵선택창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 맵 = await 맵선택창.지금(game);
      await 맵.맵이될때까지돌리기('소심한 눈사람');
    });
    await test.step('소심한 눈사람에서 R 키 입력', async () => {
      const 맵 = await 맵선택창.지금(game);
      await verify('[맵 선택] 창에 "소심한 눈사람"이 표시된다', await 맵.맵이름(), '소심한 눈사람', { blocker: true });
      const 랭킹 = await 맵.랭킹창열기();
      await verify('[랭킹] 창 제목 아래 "소심한 눈사람"이 표시된다', await 랭킹.맵이름(), '소심한 눈사람');
    });
    await test.step('[랭킹] 창 닫기', async () => {
      await 랭킹창닫기(game);
    });
    await test.step('[맵 선택] 창에서 메리 크리스마스로 이동', async () => {
      const 맵 = await 맵선택창.지금(game);
      await 맵.맵이될때까지돌리기('메리 크리스마스');
    });
    await test.step('메리 크리스마스에서 R 키 입력', async () => {
      const 맵 = await 맵선택창.지금(game);
      await verify('[맵 선택] 창에 "메리 크리스마스"가 표시된다', await 맵.맵이름(), '메리 크리스마스', { blocker: true });
      const 랭킹 = await 맵.랭킹창열기();
      await verify('[랭킹] 창 제목 아래 "메리 크리스마스"가 표시된다', await 랭킹.맵이름(), '메리 크리스마스');
    });
  });

  await test.case(랭킹안내, async () => {
    await test.step('[랭킹] 창 진입', async () => {
      await verify('[랭킹] 창이 노출된다', await 랭킹창.지금(game).then(() => true, () => false), true, { blocker: true });
      const 창 = await 랭킹창.지금(game);
      await verify('[1인] · [2인] · [3인] · [4인] · [내 기록] 탭이 노출된다', await 랭킹탭이름들(game), '[1인] · [2인] · [3인] · [4인] · [내 기록]');
      await verify('"지금은 랭킹을 볼 수 없어요" 문구가 노출된다', await 창.본문안내글(), '지금은 랭킹을 볼 수 없어요');
    });
  });
});
