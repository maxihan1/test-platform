import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  미리보기닫기,
  새튜토리얼에들어가기,
  일시정지창다시열기,
  진행시간이흐르나,
} from './helpers/case-tutorial.helper.js';
import { 일시정지창 } from './pages/pause.page.js';
import { 일시정지가이드창 } from './pages/pause-guide.page.js';
import { 일시정지환경설정창 } from './pages/pause-setting.page.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 창열기 = defineCase({
  tcId: 'CGP-FN-704',
  name: '튜토리얼에서 Esc 를 누르면 일시정지 창에 「돌아가기」 · 「게임 가이드」 · 「환경설정」 · 「메인메뉴」 버튼이 보인다',
  platforms: ['windows'],
  precondition: ['튜토리얼에 들어가 있다'],
  params: null,
  expected: null,
});

const 단추반응 = defineCase({
  tcId: 'CGP-FN-705',
  name: '튜토리얼 일시정지 창에서 「돌아가기」를 누르면 창이 닫히고 튜토리얼이 이어진다',
  platforms: ['windows'],
  precondition: ['튜토리얼 일시정지 창이 떠 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-014',
  name: '튜토리얼 일시정지 창',
  platforms: ['windows'],
  precondition: [],
  cases: [창열기, 단추반응],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);
  const 창 = new 일시정지창(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(창열기, async () => {
    await test.step('튜토리얼에 새로 들어가는 것을 준비한다', async () => {
      await 새튜토리얼에들어가기(game);
      await verify('튜토리얼에 들어가 있다', await 화면.열렸나(), true, { blocker: true });
    });
    await test.step('튜토리얼에서 Esc 를 친다', async () => {
      await game.key('Escape');
      const 떴다 = await 창.떴나(10_000);
      const 돌아가기 = await verify('일시정지 창에 「돌아가기」 버튼이 보인다', 떴다 && (await 창.단추있나('돌아가기')), true);
      const 가이드 = await verify('일시정지 창에 「게임 가이드」 버튼이 보인다', 떴다 && (await 창.단추있나('게임 가이드')), true);
      const 환경설정 = await verify('일시정지 창에 「환경설정」 버튼이 보인다', 떴다 && (await 창.단추있나('환경설정')), true);
      const 메인메뉴 = await verify('일시정지 창에 「메인메뉴」 버튼이 보인다', 떴다 && (await 창.단추있나('메인메뉴')), true);
      await verify('튜토리얼에서 Esc 를 누르면 일시정지 창에 「돌아가기」 · 「게임 가이드」 · 「환경설정」 · 「메인메뉴」 버튼이 보인다', 돌아가기 && 가이드 && 환경설정 && 메인메뉴, true);
    });
  });

  await test.case(단추반응, async () => {
    await test.step('튜토리얼 일시정지 창에서 「돌아가기」를 누른다', async () => {
      await 창.누르기('돌아가기');
      const 닫힘 = await verify('일시정지 창이 닫힌다', await 창.닫혔나(10_000), true);
      const 이어짐 = await verify('튜토리얼 진행 시간이 다시 흐른다', await 진행시간이흐르나(game), true);
      await verify('튜토리얼 일시정지 창에서 「돌아가기」를 누르면 창이 닫히고 튜토리얼이 이어진다', 닫힘 && 이어짐, true);
    });
    await test.step('「게임 가이드」를 누르기 전에 일시정지 창을 여는 것을 준비한다', async () => {
      await 일시정지창다시열기(game);
    });
    await test.step('튜토리얼 일시정지 창에서 「게임 가이드」를 누른다', async () => {
      await 창.누르기('게임 가이드');
      const 가이드 = new 일시정지가이드창(game);
      const 떴다 = await verify('튜토리얼 일시정지 창 대신 게임 가이드 창이 뜬다', await 가이드.떴나(10_000), true);
      if (떴다) await 가이드.닫기();
    });
    await test.step('「환경설정」을 누르기 전에 일시정지 창을 여는 것을 준비한다', async () => {
      await 일시정지창다시열기(game);
    });
    await test.step('튜토리얼 일시정지 창에서 「환경설정」을 누른다', async () => {
      await 창.누르기('환경설정');
      const 설정 = new 일시정지환경설정창(game);
      const 떴다 = await verify('튜토리얼 일시정지 창 대신 「환경설정」 창이 뜬다', await 설정.떴나(10_000), true);
      if (떴다) await 설정.닫기();
    });
    await test.step('「메인메뉴」를 누르기 전에 일시정지 창을 여는 것을 준비한다', async () => {
      await 일시정지창다시열기(game);
    });
    await test.step('튜토리얼 일시정지 창에서 「메인메뉴」를 누른다', async () => {
      await 창.누르기('메인메뉴');
      await verify('튜토리얼에서 메인 메뉴로 간다', await new 메인메뉴화면(game).메인메뉴인가(20_000), true);
    });
  });
});
