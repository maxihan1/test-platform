import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 글읽기, 메뉴정리, 열려있어야한다, 탭눌러열린장들 } from './helpers/case-menu.helper.js';
import { 메인메뉴로 } from './helpers/flow.helper.js';
import { 게임가이드창 } from './pages/menu-guide.page.js';

const 목차 = defineCase({
  tcId: 'CGP-FN-732',
  name: '게임 가이드를 열면 「목차」에 「게임 목표와 규칙」 · 「조작법」 · 「폭탄 던지기」 · 「고기와 식물 키우기」 · 「화면 보기」 · 「식물」 · 「나눔 플레이 경쟁」 일곱 장이 보인다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['메인 메뉴 위에 게임 가이드가 떠 있다'],
  params: null,
  expected: null,
});

const 기본조작 = defineCase({
  tcId: 'CGP-FN-734',
  name: '게임 가이드 「기본 조작」 장을 열면 키보드 조작이 이동 방향키 · 달리기 Space · 공격 Z · 식물 심기 X · 식물 회복 C · 업그레이드 C · 회수 F · 식물 변경 Q E · 폭탄 Q · 확인 Enter · 취소 Esc · 메뉴 Esc 로 보인다',
  platforms: ['windows'],
  precondition: ['게임 가이드가 떠 있다'],
  params: null,
  expected: null,
});

const 탭과닫기 = defineCase({
  tcId: 'CGP-FN-733',
  name: '게임 가이드에서 위쪽 탭을 하나씩 누르면 1~7번 탭마다 그 탭의 장이 열린다',
  platforms: ['windows'],
  precondition: ['게임 가이드가 떠 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-003',
  name: '게임 가이드 — 목차 · 기본 조작 · 탭과 닫기',
  platforms: ['windows'],
  precondition: ['게임이 켜져 메인 메뉴에 있다'],
  cases: [목차, 기본조작, 탭과닫기],
});

test(procedure, async ({ game }) => {
  const 가이드 = new 게임가이드창(game);

  await test.cleanup('열려 있는 창을 닫고 메인 메뉴로 돌아간다', async () => {
    await 메뉴정리(game);
  });

  await test.case(목차, async () => {
    await test.step('메인 메뉴에서 「Q」를 눌러 게임 가이드를 연다', async () => {
      await (await 메인메뉴로(game)).Q누르기().catch(() => undefined);
      await verify('게임 가이드가 열려 있다', await 가이드.열렸나(), true, { blocker: true });
    });
    await test.step('게임 가이드 「목차」를 확인한다', async () => {
      const 제목 = await verify('「목차」 제목이 보인다', await 글읽기(() => 가이드.목차제목읽기()), '목차');
      const 장들 = await verify(
        '「목차」의 장 이름이 「게임 목표와 규칙」 · 「조작법」 · 「폭탄 던지기」 · 「고기와 식물 키우기」 · 「화면 보기」 · 「식물」 · 「나눔 플레이 경쟁」 순서다',
        (await 가이드.목차장이름들읽기().catch(() => [] as string[])).join(' · '),
        '게임 목표와 규칙 · 조작법 · 폭탄 던지기 · 고기와 식물 키우기 · 화면 보기 · 식물 · 나눔 플레이 경쟁',
      );
      await verify('「목차」에 「게임 목표와 규칙」 · 「조작법」 · 「폭탄 던지기」 · 「고기와 식물 키우기」 · 「화면 보기」 · 「식물」 · 「나눔 플레이 경쟁」 일곱 장이 보인다', 제목 && 장들, true);
    });
  });

  await test.case(기본조작, async () => {
    await test.step('게임 가이드 「기본 조작」 장을 연다', async () => {
      await 열려있어야한다(가이드, '게임 가이드 창');
      await 가이드.탭누르기(2).catch(() => undefined);
      const 글들 = await 가이드.기본조작글들읽기().catch(() => [] as string[]);
      const 이동 = await verify('「이동」 줄이 보인다', 글들.some((글) => 글.startsWith('이동')), true);
      const 달리기 = await verify('「달리기 Space」 줄이 보인다', 글들.includes('달리기 Space'), true);
      const 공격 = await verify('「공격 Z」 줄이 보인다', 글들.includes('공격 Z'), true);
      const 심기 = await verify('「식물 심기 X」 줄이 보인다', 글들.includes('식물 심기 X'), true);
      const 회복 = await verify('「식물 회복 C」 줄이 보인다', 글들.includes('식물 회복 C'), true);
      const 업그레이드 = await verify('「업그레이드 C」 줄이 보인다', 글들.includes('업그레이드 C'), true);
      const 회수 = await verify('「회수 F」 줄이 보인다', 글들.includes('회수 F'), true);
      const 변경 = await verify('「식물 변경 Q E」 줄이 보인다', 글들.includes('식물 변경 Q E'), true);
      const 폭탄 = await verify('「폭탄 Q」 줄이 보인다', 글들.includes('폭탄 Q'), true);
      const 확인 = await verify('「확인 Enter」 줄이 보인다', 글들.includes('확인 Enter'), true);
      const 취소 = await verify('「취소 Esc」 줄이 보인다', 글들.includes('취소 Esc'), true);
      const 메뉴줄 = await verify('「메뉴 Esc」 줄이 보인다', 글들.includes('메뉴 Esc'), true);
      await verify(
        '키보드 조작이 이동 방향키 · 달리기 Space · 공격 Z · 식물 심기 X · 식물 회복 C · 업그레이드 C · 회수 F · 식물 변경 Q E · 폭탄 Q · 확인 Enter · 취소 Esc · 메뉴 Esc 로 보인다',
        이동 && 달리기 && 공격 && 심기 && 회복 && 업그레이드 && 회수 && 변경 && 폭탄 && 확인 && 취소 && 메뉴줄,
        true,
      );
    });
  });

  await test.case(탭과닫기, async () => {
    await test.step('게임 가이드 위쪽 탭을 1번부터 7번까지 차례로 누른다', async () => {
      await 열려있어야한다(가이드, '게임 가이드 창');
      await verify('1~7번 탭마다 그 탭의 장이 열린다', await 탭눌러열린장들(가이드), '1,2,3,4,5,6,7');
    });
    await test.step('게임 가이드에서 Esc 를 누른다', async () => {
      const 닫힘 = await 가이드.Esc로닫기().then(() => true, () => false);
      await verify('게임 가이드 창이 닫힌다', 닫힘, true);
    });
  });
});
