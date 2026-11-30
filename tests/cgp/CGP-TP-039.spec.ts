import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 가이드그림될때까지, 글읽기, 메뉴정리 } from './helpers/case-menu.helper.js';
import { 메인메뉴로 } from './helpers/flow.helper.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';

const 버튼그림 = defineCase({
  tcId: 'CGP-FN-710',
  name: '패드 버튼과 키보드 키를 번갈아 누르면 버튼 그림이 패드 입력 뒤에는 패드 그림으로, 키보드 입력 뒤에는 키보드 그림으로 바뀐다',
  platforms: ['windows-switch'],
  precondition: ['switch 패드가 연결되어 있다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-039',
  name: '패드 버튼 그림',
  platforms: ['windows-switch'],
  precondition: ['switch 패드가 연결되어 있다'],
  cases: [버튼그림],
});

test(procedure, async ({ game }) => {
  const 메뉴 = new 메인메뉴화면(game);

  await test.cleanup('키보드로 되돌리고 메인 메뉴로 돌아간다', async () => {
    await 메뉴정리(game);
    await 메뉴.키보드로오른쪽누르기();
  });

  await test.case(버튼그림, async () => {
    await test.step('메인 메뉴를 연다', async () => {
      await 메인메뉴로(game);
      await verify('메인 메뉴가 열려 있다', await 메뉴.메인메뉴인가(), true, { blocker: true });
    });
    await test.step('패드 버튼과 키보드 키를 번갈아 누른다', async () => {
      await verify('연결된 패드가 switch 패드다', await 글읽기(() => 메뉴.패드종류읽기()), 'switch');
      await 메뉴.패드로아래누르기();
      await 메뉴.아래안내그림될때까지('패드', 5_000).catch(() => undefined);
      const 패드안내 = await verify('패드 입력 뒤 화면 아래 조작 안내 그림이 패드 그림이다', await 메뉴.아래안내그림읽기(), '패드');
      const 패드가이드 = await verify('패드 입력 뒤 게임 가이드 버튼 그림이 패드 그림이다', await 가이드그림될때까지(메뉴, '패드'), '패드');
      await 메뉴.키보드로오른쪽누르기();
      await 메뉴.아래안내그림될때까지('키보드', 5_000).catch(() => undefined);
      const 키보드안내 = await verify('키보드 입력 뒤 화면 아래 조작 안내 그림이 키보드 그림이다', await 메뉴.아래안내그림읽기(), '키보드');
      const 키보드가이드 = await verify('키보드 입력 뒤 게임 가이드 버튼 그림이 키보드 그림이다', await 가이드그림될때까지(메뉴, '키보드'), '키보드');
      await verify('버튼 그림이 패드 입력 뒤에는 패드 그림으로, 키보드 입력 뒤에는 키보드 그림으로 바뀐다', 패드안내 && 패드가이드 && 키보드안내 && 키보드가이드, true);
    });
  });
});
