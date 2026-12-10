import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 딥링크열기, 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 서버 } from './helpers/app.helper.js';
import { 앱메인화면떴나 } from './helpers/invite-onboard.helper.js';
import { 시스템토스트읽기 } from './helpers/onboarding.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_LOGIN_018 = defineCase({
  tcId: 'MDA-FN-LOGIN-018',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback?error=access_denied&error_description=QAdenied" 진입 시 "QAdenied" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '[다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_019 = defineCase({
  tcId: 'MDA-FN-LOGIN-019',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback?error=access_denied" 진입 시 "access_denied" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '[다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_020 = defineCase({
  tcId: 'MDA-FN-LOGIN-020',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback?code=qa_wrong_code" 진입 시 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '[다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-191',
  name: '로그인 경로 — 앱 안 브라우저까지 간 뒤 오류가 담긴 딥링크로 돌아와 토스트를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_018, FN_LOGIN_019, FN_LOGIN_020],
});

test(procedure, async ({ driver }) => {
  const 서버고르기 = new 서버고르기화면(driver);
  const 로그인경로로 = async (): Promise<boolean> => {
    await 서버고르기맞추기(driver, '로그인');
    return 서버고르기.로그인경로떴나();
  };
  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에있나 = async (조각: string): Promise<boolean> => (await driver.getLogs('logcat')).some((줄) => JSON.stringify(줄).includes(조각));
  const 딥링크열고토스트읽기 = async (주소: string): Promise<string> =>
    움직이는화면에서(driver, async () => {
      await 딥링크열기(driver, 주소);
      return 시스템토스트읽기(driver);
    });

  await test.cleanup('치울 것 없음 — 로그인을 끝내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_LOGIN_018, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?error=access_denied&error_description=QAdenied" 진입', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 서버);
      await verify('[다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 앱로그비우기();
      const 토스트 = await 딥링크열고토스트읽기('org.joinmastodon.android-auth://callback?error=access_denied&error_description=QAdenied');
      const 메인 = await 앱메인화면떴나(driver);
      await verify('앱 로그에 인증 콜백 딥링크 수신이 남는다', await 앱로그에있나('android-auth://callback'), true);
      await verify('메인 화면으로 이동한다', 메인, true);
      if (토스트 === '') await verify.unread('"QAdenied" 토스트가 노출된다', '딥링크를 연 직후 토스트가 금방 사라져 글을 못 읽었다');
      await verify('"QAdenied" 토스트가 노출된다', 토스트.includes('QAdenied'), true);
    });
  });

  await test.case(FN_LOGIN_019, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?error=access_denied" 진입', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 서버);
      await verify('[다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 앱로그비우기();
      const 토스트 = await 딥링크열고토스트읽기('org.joinmastodon.android-auth://callback?error=access_denied');
      const 메인 = await 앱메인화면떴나(driver);
      await verify('앱 로그에 인증 콜백 딥링크 수신이 남는다', await 앱로그에있나('android-auth://callback'), true);
      await verify('메인 화면으로 이동한다', 메인, true);
      if (토스트 === '') await verify.unread('"access_denied" 토스트가 노출된다', '딥링크를 연 직후 토스트가 금방 사라져 글을 못 읽었다');
      await verify('"access_denied" 토스트가 노출된다', 토스트.includes('access_denied'), true);
    });
  });

  await test.case(FN_LOGIN_020, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?code=qa_wrong_code" 진입', async () => {
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await 로그인경로로(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 서버);
      await verify('[다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 앱로그비우기();
      const 토스트 = await 딥링크열고토스트읽기('org.joinmastodon.android-auth://callback?code=qa_wrong_code');
      const 메인 = await 앱메인화면떴나(driver);
      await verify('앱 로그에 mastodon.maxihan.com 토큰 요청이 남는다', await 앱로그에있나(`${서버}/oauth/token`), true);
      await verify('메인 화면으로 이동한다', 메인, true);
      if (토스트 === '') await verify.unread('오류 토스트가 노출된다', '딥링크를 연 직후 오류 토스트가 금방 사라져 글을 못 읽었다');
      await verify('오류 토스트가 노출된다', 토스트 !== '', true);
    });
  });
});
