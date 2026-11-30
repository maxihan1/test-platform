import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 메인메뉴로 } from './helpers/flow.helper.js';
import { type 게임가이드창 } from './pages/menu-guide.page.js';

const 장아래안내 = defineCase({
  tcId: 'CGP-FN-848',
  name: '첫 장 아래 안내를 확인하면 장 아래에 「쪽 넘기기」와 「Esc」 「목차로」 안내가 보인다',
  platforms: ['windows'],
  precondition: ['메인 메뉴에서 게임 가이드 첫 장이 열려 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-045',
  name: '게임 가이드 장 아래 안내',
  platforms: ['windows'],
  precondition: [],
  cases: [장아래안내],
});

test(procedure, async ({ game }) => {
  let 가이드: 게임가이드창 | undefined;

  await test.cleanup('열린 게임 가이드를 닫는다', async () => {
    if (가이드 !== undefined) await 가이드.Esc로닫기().catch(() => undefined);
  });

  await test.case(장아래안내, async () => {
    await test.step('메인 메뉴에서 게임 가이드를 열고 첫 장 탭을 누른다', async () => {
      const 메뉴 = await 메인메뉴로(game);
      가이드 = await 메뉴.Q누르기();
      await 가이드.탭누르기(1);
      await verify('게임 가이드 첫 장이 열려 있다', await 가이드.장열렸나(1), true, { blocker: true });
    });
    await test.step('첫 장 아래 안내를 확인한다', async () => {
      const 안내 = await (가이드 as 게임가이드창).장아래안내읽기();
      const 쪽 = await verify('장 아래에 「쪽 넘기기」 안내가 보인다', 안내.쪽넘기기, '쪽 넘기기');
      const 키 = await verify('장 아래 목차 안내 키가 「Esc」다', 안내.목차키, 'Esc');
      const 목차 = await verify('장 아래에 「목차로」 안내가 보인다', 안내.목차로, '목차로');
      await verify('장 아래에 「쪽 넘기기」와 「Esc」 「목차로」 안내가 보인다', 쪽 && 키 && 목차, true);
    });
  });
});
