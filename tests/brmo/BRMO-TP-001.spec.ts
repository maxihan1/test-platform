import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 메인메뉴로 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 종료확인창 } from './pages/quit.page.js';

const 실행직후 = defineCase({
  tcId: 'BRMO-FN-SCREEN-001',
  name: '게임 실행 시 메인 메뉴 화면에 [로그인] 창이 노출된다',
  platforms: ['android'],
  precondition: ['게임 실행 직후 상태'],
  params: null,
  expected: null,
});

const 창제목 = defineCase({
  tcId: 'BRMO-FN-LOGIN-046',
  name: '로그인 화면 진입 시 로그인 창 제목에 "로그인" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 아이디안내 = defineCase({
  tcId: 'BRMO-FN-LOGIN-047',
  name: '로그인 화면 아이디 입력칸 비움 상태 진입 시 아이디 입력칸 안내 글에 "아이디" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 비밀번호안내 = defineCase({
  tcId: 'BRMO-FN-LOGIN-048',
  name: '로그인 화면 비밀번호 입력칸 비움 상태 진입 시 비밀번호 입력칸 안내 글에 "비밀번호" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 비밀번호가림 = defineCase({
  tcId: 'BRMO-FN-LOGIN-049',
  name: '로그인 화면 비밀번호 입력칸에 "abc123" 입력 시 비밀번호 입력칸 글자가 가림 글자로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 버전표기 = defineCase({
  tcId: 'BRMO-FN-LOGIN-050',
  name: '로그인 화면 오른쪽 아래 버전 표기 영역 진입 시 오른쪽 아래에 "v0.1 · Unity Boss Room 기반" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 종료확인 = defineCase({
  tcId: 'BRMO-FN-LOGIN-052',
  name: '로그인 화면 오른쪽 위 [X] 버튼 선택 시 "Exit Game?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-001',
  name: '게임을 실행해 로그인 화면의 글과 버튼을 보고 [X] 확인 창을 띄워 본다',
  platforms: ['android'],
  precondition: ['메인 메뉴 화면'],
  cases: [실행직후, 창제목, 아이디안내, 비밀번호안내, 비밀번호가림, 버전표기, 종료확인],
});

test(procedure, async ({ game }) => {
  const 화면 = new 로그인화면(game);

  await test.cleanup('떠 있는 접속 안내 창 닫기 — 바꾼 서버 상태 없음', async () => {
    await 메인메뉴로(game);
  });

  await test.step('메인 메뉴 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(실행직후, async () => {
    await test.step('게임 실행', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await game.restart();
      const 떴다 = await 로그인화면.기다리기(game, 60_000).then(
        () => true,
        () => false,
      );
      await verify('메인 메뉴 화면에 [로그인] 창이 노출된다', 떴다, true);
    });
  });

  await test.case(창제목, async () => {
    await test.step('로그인 화면 진입', async () => {
      await 로그인화면.기다리기(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await verify('로그인 창 제목에 "로그인" 문구가 노출된다', await 화면.제목(), '로그인');
      const 배치 = await game.layout(로그인화면.창);
      await verify('[로그인] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(아이디안내, async () => {
    await test.step('아이디 입력칸 비움 상태 진입', async () => {
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.아이디넣기('');
      await verify('아이디 입력칸 안내 글에 "아이디" 문구가 노출된다', await 화면.아이디안내글(), '아이디');
    });
  });

  await test.case(비밀번호안내, async () => {
    await test.step('비밀번호 입력칸 비움 상태 진입', async () => {
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.비밀번호넣기('');
      await verify('비밀번호 입력칸 안내 글에 "비밀번호" 문구가 노출된다', await 화면.비밀번호안내글(), '비밀번호');
    });
  });

  await test.case(비밀번호가림, async () => {
    await test.step('비밀번호 입력칸에 "abc123" 입력', async () => {
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await 화면.비밀번호넣기('abc123');
      const 보이는글 = await 화면.비밀번호칸글();
      await verify('비밀번호 입력칸 글자가 가림 글자로 표시된다', /^[^a-zA-Z0-9]{6}$/.test(보이는글), true);
    });
  });

  await test.case(버전표기, async () => {
    await test.step('로그인 화면 오른쪽 아래 버전 표기 영역 진입', async () => {
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await verify('오른쪽 아래에 "v0.1 · Unity Boss Room 기반" 문구가 노출된다', await 화면.버전글(), 'v0.1 · Unity Boss Room 기반');
    });
  });

  await test.case(종료확인, async () => {
    await test.step('오른쪽 위 [X] 버튼 선택', async () => {
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      const 창 = await 종료확인창.열기(game);
      await verify('"Exit Game?" 확인 창이 노출된다', await 창.묻는글(), 'Exit Game?');
      const 배치 = await game.layout(종료확인창.창);
      await verify('[종료 확인] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await 창.취소();
    });
  });
});
