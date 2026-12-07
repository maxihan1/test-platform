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

const FN_LOGIN_005 = defineCase({
  tcId: 'MDA-FN-LOGIN-005',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback?error=access_denied&error_description=QAdenied" 진입 시 "QAdenied" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail("QAdenied" 토스트가 노출된다) — 케이스의 토스트 읽기가 한 번도 못 읽었다 (해 본 것: 20261206033157750-로그인-거절-딥링크.json · 로그인 브라우저 연 뒤 거절 딥링크로 돌아오기 2번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_006 = defineCase({
  tcId: 'MDA-FN-LOGIN-006',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback?error=access_denied" 진입 시 "access_denied" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("access_denied" 토스트가 노출된다) — 디바이스 살펴보기에서도 토스트를 못 봤다 (해 본 것: 20261206033157750-로그인-거절-딥링크.json · 로그인 브라우저 연 뒤 거절 딥링크로 돌아오기 2번)',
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

const FN_LOGIN_009 = defineCase({
  tcId: 'MDA-FN-LOGIN-009',
  name: '[서버 고르기] 화면 딥링크 "org.joinmastodon.android-auth://callback?code=qa_wrong_code" 진입 시 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(오류 토스트가 노출된다) — 케이스의 토스트 읽기가 한 번도 못 읽었다 (해 본 것: 20261206033157750-로그인-거절-딥링크.json · 로그인 브라우저 연 뒤 거절 딥링크로 돌아오기 2번)',
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_LOGIN_014 = defineCase({
  tcId: 'MDA-FN-LOGIN-014',
  name: '[서버 고르기] 화면 브라우저 앱 없이 [다음] 버튼 선택 시 "이 동작을 처리할 앱이 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 로그인 경로 [돌아오신 것을 환영합니다] 화면; 브라우저 앱 없는 기기'],
  techniques: ['동등 분할'],
  held: '보류 — 브라우저 앱이 없는 디바이스 — 테스트 디바이스에서 Chrome 을 삭제할 수 없다. 로그인 경로에서 서버를 넣으면 브라우저로 넘어간다 (해 본 것: 20261205105147834-서버칸401서버.json · 로그인 경로 서버 입력 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-081',
  name: '로그인 경로 — 브라우저로 넘어간 뒤 딥링크로 되돌아온 결과를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_008, FN_LOGIN_007, FN_LOGIN_009, FN_LOGIN_005, FN_LOGIN_006, FN_LOGIN_014],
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

  await test.case(FN_LOGIN_009, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?code=qa_wrong_code" 진입', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      await 딥링크열기(driver, 'org.joinmastodon.android-auth://callback?code=qa_wrong_code');
      await verify('오류 토스트가 노출된다', (await 토스트글(driver, 시스템토스트)) !== '', true);
      await verify('메인 화면으로 이동한다', await 시작.떴나(), true);
    });
  });

  await test.case(FN_LOGIN_005, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?error=access_denied&error_description=QAdenied" 진입', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      await 딥링크열기(driver, 'org.joinmastodon.android-auth://callback?error=access_denied&error_description=QAdenied');
      await verify('"QAdenied" 토스트가 노출된다', (await 토스트글(driver, 시스템토스트)).includes('QAdenied'), true);
      await verify('메인 화면으로 이동한다', await 시작.떴나(), true);
    });
  });

  await test.case(FN_LOGIN_006, async () => {
    await test.step('딥링크 "org.joinmastodon.android-auth://callback?error=access_denied" 진입', async () => {
      await verify('[앱 안 브라우저] 화면이 노출된다', await 브라우저까지가기(), true, { blocker: true });
      await 딥링크열기(driver, 'org.joinmastodon.android-auth://callback?error=access_denied');
      await verify('"access_denied" 토스트가 노출된다', (await 토스트글(driver, 시스템토스트)).includes('access_denied'), true);
      await verify('메인 화면으로 이동한다', await 시작.떴나(), true);
    });
  });

  await test.case(FN_LOGIN_014, async () => {
    await test.step('브라우저 앱 없이 [다음] 버튼 선택', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.로그인경로떴나(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      await verify('"이 동작을 처리할 앱이 없습니다" 토스트가 노출된다', (await 토스트글(driver, 시스템토스트)).includes('이 동작을 처리할 앱이 없습니다'), true);
    });
  });
});
