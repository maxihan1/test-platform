import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 딥링크열기, 토스트글 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인서버고르고다음, 서버고르기맞추기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_LOGIN_008 = defineCase({
  tcId: 'MDA-FN-LOGIN-008',
  name: '[시작] 화면 딥링크 "org.joinmastodon.android-auth://callback?code=qa_code" 진입 시 [시작] 화면이 그대로 유지된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면; 진행 중 인증 없음'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_007 = defineCase({
  tcId: 'MDA-FN-LOGIN-007',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback" 진입 시 새 화면이나 토스트가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-081',
  name: '로그인 경로 — 브라우저로 넘어간 뒤 딥링크로 되돌아온 결과를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_008, FN_LOGIN_007],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);
  const 서버 = new 서버고르기화면(driver);
  const 시스템토스트 = '//android.widget.Toast';

  const 브라우저까지가기 = async (): Promise<boolean> => {
    if (await 앱안브라우저떴나(driver, 2_000)) return true;
    await 서버고르기맞추기(driver, '로그인');
    await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
    return 앱안브라우저떴나(driver);
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_LOGIN_008, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?code=qa_code" 진입', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      await 딥링크열기(driver, 'org.joinmastodon.android-auth://callback?code=qa_code');
      await verify('[시작] 화면이 그대로 유지된다', await 시작.떴나(), true);
    });
  });

  await test.case(FN_LOGIN_007, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback" 진입', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      await 딥링크열기(driver, 'org.joinmastodon.android-auth://callback');
      const 토스트 = await 토스트글(driver, 시스템토스트, 5_000);
      await verify('새 화면이나 토스트가 노출되지 않는다', 토스트 === '' && (await 서버.로그인경로떴나()), true);
    });
  });
});
