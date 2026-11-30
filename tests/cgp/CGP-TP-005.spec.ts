import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글읽기, 캐릭터선택안내줄들 } from './helpers/case-menu.helper.js';
import { 기본식물, 메인메뉴로, 캐릭터선택으로 } from './helpers/flow.helper.js';
import { 캐릭터선택화면 } from './pages/char-select.page.js';
import { type 식물카드, 식물고르기창 } from './pages/plant-pick.page.js';

const 안내와칸 = defineCase({
  tcId: 'CGP-FN-713',
  name: '캐릭터 선택에 들어가면 「식물을 선택해 주세요.」 안내와 식물 칸 셋이 보인다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['빠른 시작 1P 로 캐릭터 선택에 있다'],
  params: null,
  expected: null,
});

const 조작안내 = defineCase({
  tcId: 'CGP-FN-718',
  name: '캐릭터 선택에 들어가면 아래에 조작 안내 「Q E 캐릭터 선택」 · 「이동」 · 「Tab 자세히」 · 「Enter 선택」 · 「Esc 취소」가 보인다',
  platforms: ['windows'],
  precondition: ['빠른 시작 1P 로 캐릭터 선택에 있다'],
  params: null,
  expected: null,
});

const 고르기창 = defineCase({
  tcId: 'CGP-FN-715',
  name: '식물 칸에서 Enter 를 치면 식물 다섯을 고르는 창이 열린다',
  platforms: ['windows'],
  precondition: ['캐릭터 선택에 있다', '식물 고르기 창이 열려 있다'],
  params: null,
  expected: null,
});

const 카드막대 = defineCase({
  tcId: 'CGP-FN-784',
  name: '식물 고르기 창에서 식물을 넘기면 카드의 「데미지」 · 「사거리」 · 「공격 속도」는 4칸 막대다',
  platforms: ['windows'],
  precondition: ['식물 고르기 창이 열려 있다'],
  params: null,
  expected: null,
});

const 같은칸 = defineCase({
  tcId: 'CGP-FN-783',
  name: '식물 칸에 이미 든 식물을 같은 칸에서 다시 고르면 그 칸이 빈다',
  platforms: ['windows'],
  precondition: ['식물 칸 하나에 식물이 들어 있다'],
  params: null,
  expected: null,
});

const 준비버튼 = defineCase({
  tcId: 'CGP-FN-717',
  name: '식물 칸 셋을 다 채우면 「준비」 버튼이 뜬다',
  platforms: ['windows'],
  precondition: ['식물 칸이 비어 있다'],
  params: null,
  expected: null,
});

const 다시켜기 = defineCase({
  tcId: 'CGP-FN-714',
  name: '식물 칸 셋을 채운 뒤 게임을 껐다 켜면 캐릭터 선택의 식물 칸 셋이 그대로 남아 있다',
  platforms: ['windows'],
  precondition: ['식물 칸 셋이 다 차 있다'],
  techniques: ['오류 추정'],
  params: null,
  expected: null,
});

const 다른칸식물 = defineCase({
  tcId: 'CGP-FN-716',
  name: '이미 다른 칸에 있는 식물을 고르면 그 다른 칸이 빈다',
  platforms: ['windows'],
  precondition: ['식물 칸 둘에 서로 다른 식물이 들어 있다'],
  held: '보류 — 게임 글과 잰 값이 다름',
  params: null,
  expected: z.object({
    다른칸식물: z
      .string()
      .describe(
        '다른 칸에 든 식물을 고른 뒤 그 다른 칸에 남는 식물 — 칸이 비면 「없음」. 게임 글: 「다른 칸이 비고 고른 칸으로 옮겨진다」 · 잰 값: 「1번 칸에서 다른 칸에 든 식물을 고르면 그 칸이 비지 않고 두 칸의 식물이 자리를 바꿨다(아기별꽃 · 쌍둥이 꽃 · 불꽃 에서 쌍둥이 꽃 → 쌍둥이 꽃 · 아기별꽃 · 불꽃)」',
      ),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-005',
  name: '캐릭터 선택 — 식물 칸 채우기',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [안내와칸, 조작안내, 고르기창, 카드막대, 같은칸, 준비버튼, 다시켜기, 다른칸식물],
});

test(procedure, async ({ game }) => {
  const 화면 = new 캐릭터선택화면(game);
  const 고르기 = new 식물고르기창(game);
  let 카드들: 식물카드[] = [];
  let 든식물 = '';

  await test.cleanup('캐릭터 선택에서 나와 메인 메뉴로 돌아간다', async () => {
    await 메인메뉴로(game);
  });

  await test.case(안내와칸, async () => {
    await test.step('캐릭터 선택을 준비한다', async () => {
      await 캐릭터선택으로(game);
      await verify('캐릭터 선택이 열려 있다', await 화면.장면읽기(), 'CharSelectLocal', { blocker: true });
    });
    await test.step('캐릭터 선택 화면의 안내와 식물 칸을 확인한다', async () => {
      await 화면.식물칸단계로().catch(() => undefined);
      const 안내 = await verify('「식물을 선택해 주세요.」 안내가 보인다', await 글읽기(() => 화면.식물안내글읽기()), '식물을 선택해 주세요.');
      const 칸 = await verify('식물 칸 셋이 보인다', await 화면.칸셋보이나(), true);
      await verify('캐릭터 선택에 들어가면 「식물을 선택해 주세요.」 안내와 식물 칸 셋이 보인다', 안내 && 칸, true);
    });
  });

  await test.case(조작안내, async () => {
    await test.step('캐릭터 선택 아래 조작 안내를 확인한다', async () => {
      const 줄들 = await 캐릭터선택안내줄들(화면);
      const 바꿈 = await verify('「Q E 캐릭터 선택」 안내가 보인다', 줄들[0], 'Q E 캐릭터 선택');
      const 이동 = await verify('「이동」 안내가 보인다', 줄들[1], '이동');
      const 자세히 = await verify('「Tab 자세히」 안내가 보인다', 줄들[2], 'Tab 자세히');
      const 선택 = await verify('「Enter 선택」 안내가 보인다', 줄들[3], 'Enter 선택');
      const 취소 = await verify('「Esc 취소」 안내가 보인다', 줄들[4], 'Esc 취소');
      await verify('캐릭터 선택에 들어가면 아래에 조작 안내 「Q E 캐릭터 선택」 · 「이동」 · 「Tab 자세히」 · 「Enter 선택」 · 「Esc 취소」가 보인다', 바꿈 && 이동 && 자세히 && 선택 && 취소, true);
    });
  });

  await test.case(고르기창, async () => {
    await test.step('식물 칸에서 Enter 를 친다', async () => {
      await 화면.식물칸단계로();
      await 화면.칸고르기(1);
      const 열림 = await 화면.칸에서Enter누르기().then(() => true, () => false);
      const 창 = await verify('식물 고르기 창이 열린다', 열림, true);
      카드들 = await 고르기.식물다섯읽기().catch(() => [] as 식물카드[]);
      const 다섯 = await verify('식물 카드가 다섯 가지다', new Set(카드들.map((카드) => 카드.이름)).size, 5);
      await verify('식물 칸에서 Enter 를 치면 식물 다섯을 고르는 창이 열린다', 창 && 다섯, true);
    });
    await test.step('식물 고르기 창에서 식물 하나를 고른다', async () => {
      await 고르기.식물로가기('쌍둥이 꽃');
      const 카드 = await 고르기.지금카드();
      const 이름 = await verify('고른 식물의 이름이 보인다', 카드.이름.replace(/\s/g, ''), '쌍둥이꽃');
      const 태그 = await verify('고른 식물의 태그가 보인다', 카드.태그.length > 0, true);
      const 데미지 = await verify('「데미지」 글이 보인다', 카드.막대글['데미지'], '데미지');
      const 사거리 = await verify('「사거리」 글이 보인다', 카드.막대글['사거리'], '사거리');
      const 속도 = await verify('「공격 속도」 글이 보인다', 카드.막대글['공격속도'], '공격 속도');
      await verify('고른 식물의 이름 · 태그 · 「데미지」 · 「사거리」 · 「공격 속도」가 보인다', 이름 && 태그 && 데미지 && 사거리 && 속도, true);
    });
  });

  await test.case(카드막대, async () => {
    await test.step('식물 고르기 창에서 식물을 넘기며 카드의 막대를 확인한다', async () => {
      if (!(await 고르기.열렸나(10_000))) throw new Error('식물 고르기 창이 열려 있지 않습니다');
      카드들 = await 고르기.식물다섯읽기();
      await verify('식물 고르기 창에서 식물을 넘기면 카드의 「데미지」 · 「사거리」 · 「공격 속도」는 4칸 막대다', 카드들.map((카드) => 카드.막대칸수).join(','), '4,4,4,4,4');
    });
    await test.step('식물 다섯의 막대 켜진 칸 수를 견준다', async () => {
      const 조합들 = new Set(카드들.map((카드) => `${카드.켜진칸.데미지}/${카드.켜진칸.사거리}/${카드.켜진칸.공격속도}`));
      await verify('식물마다 막대의 켜진 칸 수가 다르다', 조합들.size, 5);
      if (await 고르기.열렸나(1_000)) await 고르기.Esc누르기();
    });
  });

  await test.case(같은칸, async () => {
    await test.step('든 식물이 있는 식물 칸을 준비한다', async () => {
      await 화면.식물칸단계로();
      if ((await 화면.칸식물읽기(1)) === '') await 화면.칸에식물고르기(1, '불 꽃');
      든식물 = await 화면.칸식물읽기(1);
      if (든식물 === '') throw new Error('식물 칸 1 에 식물이 채워지지 않았습니다');
    });
    await test.step('같은 칸에서 든 식물을 다시 고른다', async () => {
      await 화면.칸에식물고르기(1, 든식물).catch(() => undefined);
      await verify('식물 칸에 이미 든 식물을 같은 칸에서 다시 고르면 그 칸이 빈다', await 화면.칸식물읽기(1), '');
    });
  });

  await test.case(준비버튼, async () => {
    await test.step('식물 칸 셋을 다 채운다', async () => {
      await 화면.칸셋채우기(기본식물).catch(() => undefined);
      await verify('식물 칸 셋을 다 채우면 「준비」 버튼이 뜬다', await 화면.준비떴나(), true);
    });
  });

  await test.case(다시켜기, async () => {
    await test.step('게임을 껐다 켠 뒤 캐릭터 선택에 다시 들어간다', async () => {
      const 앞 = await 화면.칸셋읽기();
      if (앞.some((칸) => 칸 === '')) throw new Error(`식물 칸 셋이 다 차 있지 않습니다 (지금 ${앞.join(' · ')})`);
      await game.restart();
      const 새화면 = await 캐릭터선택으로(game);
      await 새화면.식물칸단계로();
      await verify('식물 칸 셋을 채운 뒤 게임을 껐다 켜면 캐릭터 선택의 식물 칸 셋이 그대로 남아 있다', (await 새화면.칸셋읽기()).join(' · '), 앞.join(' · '));
    });
  });

  await test.case(다른칸식물, async ({ expected }) => {
    await test.step('서로 다른 식물이 든 식물 칸 둘을 준비한다', async () => {
      await 화면.칸셋채우기(['불 꽃', '쌍둥이 꽃', '아기별꽃']);
    });
    await test.step('한 칸에서 다른 칸에 든 식물을 고른다', async () => {
      await 화면.칸에식물고르기(1, '쌍둥이 꽃');
      const 남은 = (await 화면.칸식물읽기(2)) || '없음';
      await verify('이미 다른 칸에 있는 식물을 고르면 그 다른 칸이 빈다', 남은, expected.다른칸식물);
    });
    await test.step('고른 칸에 든 식물을 확인한다', async () => {
      await verify('고른 칸으로 그 식물이 옮겨진다', await 화면.칸식물읽기(1), '쌍둥이 꽃');
    });
  });
});
