import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글읽기, 맵선택안내줄들 } from './helpers/case-menu.helper.js';
import { 기본식물, 메인메뉴로, 캐릭터선택으로 } from './helpers/flow.helper.js';
import { 알림창 } from './pages/alert.page.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';
import { 맵선택창 } from './pages/map-select.page.js';
import { 랭킹창 } from './pages/ranking.page.js';

const 맵선택열기 = defineCase({
  tcId: 'CGP-FN-721',
  name: '「준비」를 누르면 「맵 선택」 창에 맵 이름 「소심한 눈사람」 · 「소형」 · 「쉬움」과 좌우 버튼 · 「랭킹」 버튼이 보인다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['캐릭터 선택에서 식물 칸 셋이 차 있다'],
  params: null,
  expected: null,
});

const 조작안내 = defineCase({
  tcId: 'CGP-FN-762',
  name: '「맵 선택」 창을 열면 아래에 조작 안내 「Q E 이동」 · 「Enter 선택」 · 「Esc 취소」 · 「R 랭킹」이 보인다',
  platforms: ['windows'],
  precondition: ['「맵 선택」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 맵열개 = defineCase({
  tcId: 'CGP-FN-754',
  name: '「맵 선택」 창에서 E 로 넘기면 맵 열 개가 소심한 눈사람(소형 · 쉬움) · 메리 크리스마스(소형 · 보통) · 가을 밤의 허수아비(중형 · 보통) · 회오리 절벽(중형 · 어려움) · 고양이 마을(대형 · 어려움) · 고요한 유적지(중형 · 지옥) · 들쑥날쑥 해변(중형 · 어려움) · 고양이 마을 2(대형 · 지옥) · 고요한 유적지 2(중형 · 지옥) · 들쑥날쑥 해변 2(중형 · 어려움) 차례로 보인다',
  platforms: ['windows'],
  precondition: ['「맵 선택」 창이 떠 있다'],
  params: null,
  expected: z.object({
    맵차례: z
      .string()
      .describe('맵 열 개의 차례 — 이름(크기 · 난이도)을 · 로 이은 글')
      .default(
        '소심한 눈사람(소형 · 쉬움) · 메리 크리스마스(소형 · 보통) · 가을 밤의 허수아비(중형 · 보통) · 회오리 절벽(중형 · 어려움) · 고양이 마을(대형 · 어려움) · 고요한 유적지(중형 · 지옥) · 들쑥날쑥 해변(중형 · 어려움) · 고양이 마을 2(대형 · 지옥) · 고요한 유적지 2(중형 · 지옥) · 들쑥날쑥 해변 2(중형 · 어려움)',
      ),
  }),
});

const 랭킹창열기 = defineCase({
  tcId: 'CGP-FN-722',
  name: '「맵 선택」 창에서 「랭킹」을 누르면 「랭킹」 창에 맵 이름 · 「1인」~「4인」 · 「내 기록」이 보인다',
  platforms: ['windows'],
  precondition: ['「맵 선택」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 랭킹안내 = defineCase({
  tcId: 'CGP-FN-723',
  name: 'Steam 없이 켠 게임에서 「랭킹」 창을 열면 「지금은 랭킹을 볼 수 없어요」가 보인다',
  platforms: ['windows'],
  precondition: ['「랭킹」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 알림띄우기 = defineCase({
  tcId: 'CGP-FN-719',
  name: '캐릭터 선택에서 Esc 를 치면 「알림」 창에 「메인 메뉴로 돌아가시겠습니까?」와 「취소」 · 「확인」 버튼이 보인다',
  platforms: ['windows'],
  precondition: ['캐릭터 선택에 있다'],
  params: null,
  expected: null,
});

const 알림버튼 = defineCase({
  tcId: 'CGP-FN-720',
  name: '「메인 메뉴로 돌아가시겠습니까?」 창에서 「취소」를 누르면 창이 닫혀 캐릭터 선택에 남는다',
  platforms: ['windows'],
  precondition: ['「메인 메뉴로 돌아가시겠습니까?」 창이 떠 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-006',
  name: '맵 선택 · 랭킹 · 알림 창',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [맵선택열기, 조작안내, 맵열개, 랭킹창열기, 랭킹안내, 알림띄우기, 알림버튼],
});

test(procedure, async ({ game }) => {
  const 화면 = new 캐릭터선택화면(game);
  const 맵 = new 맵선택창(game);
  const 랭킹 = new 랭킹창(game);
  const 알림 = new 알림창(game);

  await test.cleanup('캐릭터 선택에서 나와 메인 메뉴로 돌아간다', async () => {
    await 메인메뉴로(game);
  });

  await test.case(맵선택열기, async () => {
    await test.step('식물 칸 셋이 찬 캐릭터 선택을 준비한다', async () => {
      await 캐릭터선택으로(game);
      const 칸 = await 화면.칸셋채우기(기본식물);
      await verify('식물 칸 셋이 차 있다', 칸.join(' · '), 기본식물.join(' · '), { blocker: true });
    });
    await test.step('캐릭터 선택에서 「준비」를 누른다', async () => {
      await 화면.준비누르기().catch(() => undefined);
      const 제목 = await verify('「맵 선택」 제목이 보인다', await 글읽기(async () => (await 맵.제목읽기()) ?? ''), '맵 선택');
      const 현재 = await 맵.지금맵읽기().catch(() => ({ 이름: '(읽지 못함)', 크기: '(읽지 못함)', 난이도: '(읽지 못함)' }));
      const 이름 = await verify('맵 이름 「소심한 눈사람」이 보인다', 현재.이름, '소심한 눈사람');
      const 크기 = await verify('「소형」이 보인다', 현재.크기, '소형');
      const 난이도 = await verify('「쉬움」이 보인다', 현재.난이도, '쉬움');
      const 좌우 = await verify('좌우 버튼이 보인다', await 맵.좌우버튼보이나().catch(() => false), true);
      const 랭킹버튼 = await verify('「랭킹」 버튼이 보인다', await 글읽기(() => 맵.랭킹버튼글읽기()), '랭킹');
      await verify('「준비」를 누르면 「맵 선택」 창에 맵 이름 「소심한 눈사람」 · 「소형」 · 「쉬움」과 좌우 버튼 · 「랭킹」 버튼이 보인다', 제목 && 이름 && 크기 && 난이도 && 좌우 && 랭킹버튼, true);
    });
  });

  await test.case(조작안내, async () => {
    await test.step('「맵 선택」 창 아래 조작 안내를 확인한다', async () => {
      if (!(await 맵.떴나(10_000))) throw new Error('「맵 선택」 창이 열려 있지 않습니다');
      const 줄들 = await 맵선택안내줄들(맵);
      const 이동 = await verify('「Q E 이동」 안내가 보인다', 줄들[0], 'Q E 이동');
      const 선택 = await verify('「Enter 선택」 안내가 보인다', 줄들[1], 'Enter 선택');
      const 취소 = await verify('「Esc 취소」 안내가 보인다', 줄들[2], 'Esc 취소');
      const 랭킹안내줄 = await verify('「R 랭킹」 안내가 보인다', 줄들[3], 'R 랭킹');
      await verify('「맵 선택」 창을 열면 아래에 조작 안내 「Q E 이동」 · 「Enter 선택」 · 「Esc 취소」 · 「R 랭킹」이 보인다', 이동 && 선택 && 취소 && 랭킹안내줄, true);
    });
  });

  await test.case(맵열개, async ({ expected }) => {
    await test.step('「맵 선택」 창에서 E 로 맵을 끝까지 넘긴다', async () => {
      if (!(await 맵.떴나(10_000))) throw new Error('「맵 선택」 창이 열려 있지 않습니다');
      const 줄들 = await 맵.맵차례읽기(10).catch(() => []);
      await verify(
        '「맵 선택」 창에서 E 로 넘기면 맵 열 개가 소심한 눈사람(소형 · 쉬움) · 메리 크리스마스(소형 · 보통) · 가을 밤의 허수아비(중형 · 보통) · 회오리 절벽(중형 · 어려움) · 고양이 마을(대형 · 어려움) · 고요한 유적지(중형 · 지옥) · 들쑥날쑥 해변(중형 · 어려움) · 고양이 마을 2(대형 · 지옥) · 고요한 유적지 2(중형 · 지옥) · 들쑥날쑥 해변 2(중형 · 어려움) 차례로 보인다',
        줄들.map((줄) => `${줄.이름}(${줄.크기} · ${줄.난이도})`).join(' · '),
        expected.맵차례,
      );
    });
  });

  await test.case(랭킹창열기, async () => {
    await test.step('「맵 선택」 창에서 「랭킹」을 누른다', async () => {
      if (!(await 맵.떴나(10_000))) throw new Error('「맵 선택」 창이 열려 있지 않습니다');
      const 맵이름 = (await 맵.맵이름읽기()) ?? '';
      const 열림 = await 맵.랭킹누르기().then(() => true, () => false);
      const 창 = await verify('「랭킹」 창이 열린다', 열림, true);
      const 이름 = await verify('맵 이름이 보인다', (await 글읽기(() => 랭킹.맵이름읽기())).includes(맵이름), true);
      const 탭 = await verify('「1인」~「4인」 탭이 보인다', (await 랭킹.인원탭읽기().catch(() => [] as string[])).join(' · '), '1인 · 2인 · 3인 · 4인');
      const 기록 = await verify('「내 기록」이 보인다', (await 글읽기(() => 랭킹.내기록읽기())).includes('내 기록'), true);
      await verify('「맵 선택」 창에서 「랭킹」을 누르면 「랭킹」 창에 맵 이름 · 「1인」~「4인」 · 「내 기록」이 보인다', 창 && 이름 && 탭 && 기록, true);
    });
  });

  await test.case(랭킹안내, async () => {
    await test.step('「랭킹」 창의 안내 글을 확인한다', async () => {
      if (!(await 랭킹.떴나(10_000))) throw new Error('「랭킹」 창이 열려 있지 않습니다');
      await verify('Steam 없이 켠 게임에서 「랭킹」 창을 열면 「지금은 랭킹을 볼 수 없어요」가 보인다', await 글읽기(() => 랭킹.안내글읽기()), '지금은 랭킹을 볼 수 없어요');
    });
  });

  await test.case(알림띄우기, async () => {
    await test.step('알림 창을 띄울 캐릭터 선택을 준비한다', async () => {
      await 랭킹.닫기();
      await 맵.Esc누르기();
      await 화면.색고르기단계로();
    });
    await test.step('캐릭터 선택에서 Esc 를 친다', async () => {
      await 알림.띄우기().catch(() => undefined);
      const 제목 = await verify('「알림」 제목이 보인다', await 글읽기(() => 알림.제목읽기()), '알림');
      const 안내 = await verify('「메인 메뉴로 돌아가시겠습니까?」 안내가 보인다', await 글읽기(() => 알림.안내글읽기()), '메인 메뉴로 돌아가시겠습니까?');
      const 취소 = await verify('「취소」 버튼이 보인다', await 글읽기(() => 알림.취소글읽기()), '취소');
      const 확인 = await verify('「확인」 버튼이 보인다', await 글읽기(() => 알림.확인글읽기()), '확인');
      await verify('캐릭터 선택에서 Esc 를 치면 「알림」 창에 「메인 메뉴로 돌아가시겠습니까?」와 「취소」 · 「확인」 버튼이 보인다', 제목 && 안내 && 취소 && 확인, true);
    });
  });

  await test.case(알림버튼, async () => {
    await test.step('알림 창에서 「취소」를 누른다', async () => {
      if (!(await 알림.떴나(10_000))) throw new Error('알림 창이 열려 있지 않습니다');
      await 알림.취소누르기().catch(() => undefined);
      const 닫힘 = await verify('알림 창이 닫힌다', await 알림.닫혔나(5_000), true);
      const 남음 = await verify('캐릭터 선택에 남는다', await 화면.장면읽기(), 'CharSelectLocal');
      await verify('「메인 메뉴로 돌아가시겠습니까?」 창에서 「취소」를 누르면 창이 닫혀 캐릭터 선택에 남는다', 닫힘 && 남음, true);
    });
    await test.step('「확인」을 누를 알림 창을 준비한다', async () => {
      await 알림.띄우기();
    });
    await test.step('알림 창에서 「확인」을 누른다', async () => {
      await 알림.확인누르기().catch(() => undefined);
      await verify('알림 창이 닫히고 메인 메뉴로 간다', await 화면.장면읽기(), 'MainMenu');
    });
  });
});
