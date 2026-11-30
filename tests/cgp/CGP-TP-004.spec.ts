import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 글읽기, 메뉴정리, 열려있어야한다 } from './helpers/case-menu.helper.js';
import { 메인메뉴로 } from './helpers/flow.helper.js';
import { 참가창 } from './pages/join.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 인원수선택창 } from './pages/player-count.page.js';

const 버튼들 = defineCase({
  tcId: 'CGP-FN-711',
  name: '「빠른시작」을 누르면 「인원수 선택」 창에 「1P」 · 「2P」 · 「3P」 · 「4P」 버튼이 보인다',
  platforms: ['windows'],
  smoke: true,
  precondition: ['메인 메뉴에서 「빠른시작」을 눌렀다'],
  params: null,
  expected: null,
});

const 참가창글 = defineCase({
  tcId: 'CGP-FN-785',
  name: '「인원수 선택」에서 「2P」를 누르면 참가 창에 「함께 할 친구를 모아 주세요」 · 「사용할 컨트롤러에서 동시에 눌러 참가」 · 「키보드에서 동시에 눌러 참가」 · 사람 수만큼의 「눌러서 참가」 칸 · 「Esc 뒤로」 · 「0 / 2」가 보인다',
  platforms: ['windows'],
  precondition: ['「인원수 선택」 창이 떠 있다'],
  params: null,
  expected: null,
});

const 참가창Esc = defineCase({
  tcId: 'CGP-FN-786',
  name: '참가 창에서 Esc 를 치면 「인원수 선택」 창으로 돌아간다',
  platforms: ['windows'],
  precondition: ['참가 창이 떠 있다'],
  params: null,
  expected: null,
});

const 버튼반응 = defineCase({
  tcId: 'CGP-FN-712',
  name: '「인원수 선택」 창에서 「2P」를 누르면 참가 창이 뜬다',
  platforms: ['windows'],
  precondition: ['「인원수 선택」 창이 떠 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-004',
  name: '인원수 선택과 참가 창',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [버튼들, 참가창글, 참가창Esc, 버튼반응],
});

test(procedure, async ({ game }) => {
  const 메뉴 = new 메인메뉴화면(game);
  const 인원창 = new 인원수선택창(game);
  const 참가 = new 참가창(game);

  await test.cleanup('열려 있는 창을 닫고 메인 메뉴로 돌아간다', async () => {
    await 메뉴정리(game);
  });

  await test.case(버튼들, async () => {
    await test.step('「인원수 선택」 창을 준비한다', async () => {
      await (await 메인메뉴로(game)).빠른시작누르기().catch(() => undefined);
      await verify('「인원수 선택」 창이 열려 있다', await 인원창.열렸나(), true, { blocker: true });
    });
    await test.step('「인원수 선택」 창의 버튼을 확인한다', async () => {
      const 일 = await verify('「1P」 버튼이 보인다', await 글읽기(() => 인원창.버튼글읽기(1)), '1P');
      const 이 = await verify('「2P」 버튼이 보인다', await 글읽기(() => 인원창.버튼글읽기(2)), '2P');
      const 삼 = await verify('「3P」 버튼이 보인다', await 글읽기(() => 인원창.버튼글읽기(3)), '3P');
      const 사 = await verify('「4P」 버튼이 보인다', await 글읽기(() => 인원창.버튼글읽기(4)), '4P');
      await verify('「빠른시작」을 누르면 「인원수 선택」 창에 「1P」 · 「2P」 · 「3P」 · 「4P」 버튼이 보인다', 일 && 이 && 삼 && 사, true);
    });
  });

  await test.case(참가창글, async () => {
    await test.step('「인원수 선택」에서 「2P」를 누르고 참가 창을 확인한다', async () => {
      await 열려있어야한다(인원창, '「인원수 선택」 창');
      await 인원창.인원선택하기(2).catch(() => undefined);
      const 제목 = await verify('「함께 할 친구를 모아 주세요」 제목이 보인다', await 글읽기(() => 참가.제목읽기()), '함께 할 친구를 모아 주세요');
      const 컨트롤러 = await verify('「사용할 컨트롤러에서 동시에 눌러 참가」 안내가 보인다', await 글읽기(() => 참가.컨트롤러안내읽기()), '사용할 컨트롤러에서 동시에 눌러 참가');
      const 키보드 = await verify('「키보드에서 동시에 눌러 참가」 안내가 보인다', await 글읽기(() => 참가.키보드안내읽기()), '키보드에서 동시에 눌러 참가');
      const 칸들 = await verify('사람 수만큼의 「눌러서 참가」 칸이 보인다', (await 참가.눌러서참가칸글들읽기().catch(() => [] as string[])).join(' · '), '눌러서 참가 · 눌러서 참가');
      const 뒤로 = await verify('「Esc 뒤로」 안내가 보인다', await 글읽기(() => 참가.뒤로안내읽기()), 'Esc 뒤로');
      const 모인수 = await verify('「0 / 2」가 보인다', await 글읽기(() => 참가.모인수글읽기()), '0 / 2');
      await verify(
        '「인원수 선택」에서 「2P」를 누르면 참가 창에 「함께 할 친구를 모아 주세요」 · 「사용할 컨트롤러에서 동시에 눌러 참가」 · 「키보드에서 동시에 눌러 참가」 · 사람 수만큼의 「눌러서 참가」 칸 · 「Esc 뒤로」 · 「0 / 2」가 보인다',
        제목 && 컨트롤러 && 키보드 && 칸들 && 뒤로 && 모인수,
        true,
      );
    });
  });

  await test.case(참가창Esc, async () => {
    await test.step('참가 창에서 Esc 를 친다', async () => {
      await 열려있어야한다(참가, '참가 창');
      await 참가.Esc로돌아가기().catch(() => undefined);
      await verify('참가 창에서 Esc 를 치면 「인원수 선택」 창으로 돌아간다', await 인원창.열릴때까지(5_000), true);
    });
  });

  await test.case(버튼반응, async () => {
    await test.step('「인원수 선택」 창에서 「2P」를 누른다', async () => {
      await 열려있어야한다(인원창, '「인원수 선택」 창');
      const 떴다 = await 인원창.인원선택하기(2).then(() => true, () => false);
      await verify('「인원수 선택」 창에서 「2P」를 누르면 참가 창이 뜬다', 떴다, true);
    });
    await test.step('닫을 「인원수 선택」 창을 준비한다', async () => {
      await 참가.Esc로돌아가기();
      await 열려있어야한다(인원창, '「인원수 선택」 창');
    });
    await test.step('「인원수 선택」 창에서 Esc 를 친다', async () => {
      const 닫힘 = await 인원창.Esc로닫기().then(() => true, () => false);
      const 창닫힘 = await verify('「인원수 선택」 창이 닫힌다', 닫힘, true);
      const 장면 = await verify('장면이 메인 메뉴다', await 메뉴.장면읽기(), 'MainMenu');
      await verify('「인원수 선택」 창이 닫히고 메인 메뉴로 돌아간다', 창닫힘 && 장면, true);
    });
    await test.step('「1P」를 누를 「인원수 선택」 창을 준비한다', async () => {
      await 메뉴.열기();
      await 메뉴.빠른시작누르기();
    });
    await test.step('「인원수 선택」 창에서 「1P」를 누른다', async () => {
      await 인원창.인원선택하기(1, 30_000).catch(() => undefined);
      await verify('「인원수 선택」 창에서 캐릭터 선택으로 간다', await 메뉴.장면읽기().catch(() => '읽지 못함'), 'CharSelectLocal');
    });
  });
});
