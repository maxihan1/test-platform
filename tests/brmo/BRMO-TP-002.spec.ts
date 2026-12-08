import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 빨강인가, 색16진 } from './helpers/read.helper.js';
import { 안내창닫기, 메인메뉴로 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 입력안내 = '아이디와 비밀번호를 입력해 주세요';
const 아무아이디 = 'qa-tp002-id';
const 아무비밀번호 = 'qa-tp002-pass';

const 아이디비움 = defineCase({
  tcId: 'BRMO-FN-LOGIN-002',
  name: '로그인 화면 아이디 입력칸 비움 후 [게임 시작] 버튼 선택 시 창 아래에 빨간 글씨 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 비밀번호 입력 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 비밀번호비움 = defineCase({
  tcId: 'BRMO-FN-LOGIN-003',
  name: '로그인 화면 비밀번호 입력칸 비움 후 [게임 시작] 버튼 선택 시 창 아래에 빨간 글씨 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 아이디 입력 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 공백아이디 = defineCase({
  tcId: 'BRMO-FN-LOGIN-004',
  name: '로그인 화면 아이디 입력칸에 공백 3자 입력 후 [게임 시작] 선택 시 창 아래에 빨간 글씨 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 비밀번호 입력 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 오류글색 = defineCase({
  tcId: 'BRMO-FN-WIN-016',
  name: '로그인 화면 [게임 시작] 선택 시 입력 오류 줄 글자가 빨강(#FF6B5C)으로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 입력칸 비움 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-002',
  name: '로그인 화면에서 빈 칸 · 공백만 넣은 채 [게임 시작]을 눌러 막히는 것을 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [아이디비움, 비밀번호비움, 공백아이디, 오류글색],
});

test(procedure, async ({ game }) => {
  const 화면 = new 로그인화면(game);
  const 넣고누르기 = async (아이디: string, 비밀번호: string): Promise<string> => {
    await 화면.아이디넣기(아이디);
    await 화면.비밀번호넣기(비밀번호);
    await 화면.게임시작누르기();
    return 화면.아래글기다리기(입력안내);
  };

  await test.cleanup('떠 있는 접속 안내 창 닫기 · 입력칸 비우기 — 바꾼 서버 상태 없음', async () => {
    await 안내창닫기(game);
    await 화면.아이디넣기('');
    await 화면.비밀번호넣기('');
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(아이디비움, async () => {
    await test.step('아이디 입력칸 비움 후 [게임 시작] 버튼 선택', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, { blocker: true });
      const 글 = await 넣고누르기('', 아무비밀번호);
      await verify('창 아래에 빨간 글씨 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다', 글.includes(입력안내), true);
      await verify('창 아래 문구가 빨간 글씨로 표시된다', 빨강인가(색16진(await 화면.아래글색())), true);
    });
  });

  await test.case(비밀번호비움, async () => {
    await test.step('비밀번호 입력칸 비움 후 [게임 시작] 버튼 선택', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, { blocker: true });
      const 글 = await 넣고누르기(아무아이디, '');
      await verify('창 아래에 빨간 글씨 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다', 글.includes(입력안내), true);
      await verify('창 아래 문구가 빨간 글씨로 표시된다', 빨강인가(색16진(await 화면.아래글색())), true);
    });
  });

  await test.case(공백아이디, async () => {
    await test.step('아이디 입력칸에 공백 3자 입력 후 [게임 시작] 선택', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, { blocker: true });
      const 글 = await 넣고누르기('   ', 아무비밀번호);
      await verify('창 아래에 빨간 글씨 "아이디와 비밀번호를 입력해 주세요" 문구가 노출된다', 글.includes(입력안내), true);
      await verify('창 아래 문구가 빨간 글씨로 표시된다', 빨강인가(색16진(await 화면.아래글색())), true);
    });
  });

  await test.case(오류글색, async () => {
    await test.step('[게임 시작] 선택', async () => {
      await 안내창닫기(game);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, { blocker: true });
      const 글 = await 넣고누르기('', '');
      await verify('입력 오류 줄이 노출된다', 글.includes(입력안내), true, { blocker: true });
      await verify('입력 오류 줄 글자가 빨강(#FF6B5C)으로 표시된다', 색16진(await 화면.아래글색()), '#FF6B5C');
    });
  });
});
