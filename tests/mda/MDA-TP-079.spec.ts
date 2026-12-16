import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뒤로보냈다오기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 서버안내창보이나, 앱안브라우저공유버튼보이나, 앱안브라우저떴나, 앱안브라우저주소줄읽기, 확인창보이나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SERVER_011 = defineCase({
  tcId: 'MDA-FN-SERVER-011',
  name: '[서버 고르기] 화면 서버 입력칸에 앞뒤 공백을 붙인 "mastodon.maxihan.com" 입력 시 서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_001 = defineCase({
  tcId: 'MDA-FN-SERVER-001',
  name: '[서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 기기 뒤로 가기 선택 시 확인 창 없이 [시작] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_002 = defineCase({
  tcId: 'MDA-FN-SERVER-002',
  name: '[서버 고르기] 화면 서버 입력칸에 "mastodon.maxihan.com" 입력 후 앱을 5초 내렸다 올리기 시 서버 입력칸에 "mastodon.maxihan.com" 이 남아 있다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_003 = defineCase({
  tcId: 'MDA-FN-LOGIN-003',
  name: '[다음] 버튼 선택 후 앱 안 브라우저 창 대기 시 앱 안 브라우저 창 주소에 "mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; 서버 입력칸에 "mastodon.maxihan.com" 입력 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-079',
  name: '로그인 경로 — 서버 주소를 넣고 다음으로 앱 안 브라우저까지 넘어간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_011, FN_LOGIN_003, FN_SERVER_001, FN_SERVER_002],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SERVER_011, async () => {
    await test.step('서버 입력칸에 앞뒤 공백을 붙인 "mastodon.maxihan.com" 입력', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('  mastodon.maxihan.com  ');
      await 될때까지(driver, async () => (await 서버.맨위서버이름읽기(2_000)) === 'mastodon.maxihan.com', 15_000);
      await verify('서버 목록 맨 위 카드에 "mastodon.maxihan.com" 이 표시된다', await 서버.맨위서버이름읽기(), 'mastodon.maxihan.com');
    });
  });

  await test.case(FN_LOGIN_003, async () => {
    await test.step('로그인 경로 [돌아오신 것을 환영합니다] 화면에서 "mastodon.maxihan.com" 입력', async () => {
      if (await 앱안브라우저떴나(driver, 2_000)) await driver.activateApp(꾸러미);
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
    });
    await test.step('[다음] 버튼 선택 후 앱 안 브라우저 창 대기', async () => {
      await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      await verify('앱 안 브라우저 창 주소에 "mastodon.maxihan.com" 이 표시된다', (await 앱안브라우저주소줄읽기(driver)).includes('mastodon.maxihan.com'), true);
      await verify('앱 안 브라우저 창에 공유 버튼이 노출되지 않는다', await 앱안브라우저공유버튼보이나(driver), false);
    });
  });

  await test.case(FN_SERVER_001, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 기기 뒤로 가기 선택', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      if (await driver.isKeyboardShown()) await driver.hideKeyboard();
      await driver.back();
      await verify('확인 창 없이 [시작] 화면으로 이동한다', (await new 시작화면(driver).떴나(15_000)) && !(await 확인창보이나(driver, 1_000)), true);
    });
  });

  await test.case(FN_SERVER_002, async () => {
    await test.step('서버 입력칸에 "mastodon.maxihan.com" 입력 후 앱을 5초 내렸다 올리기', async () => {
      if (await 서버안내창보이나(driver, 1_000)) await driver.back();
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 서버.서버칸적기('mastodon.maxihan.com');
      await 뒤로보냈다오기(driver, 5);
      await 서버.로그인경로떴나();
      await verify('서버 입력칸에 "mastodon.maxihan.com" 이 남아 있다', await 서버.서버칸읽기(), 'mastodon.maxihan.com');
    });
  });
});
