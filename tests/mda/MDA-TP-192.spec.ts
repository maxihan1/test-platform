import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치풀기, 계정조치하기 } from './helpers/admin.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 앱메인화면떴나 } from './helpers/invite-onboard.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 웹로그인넣기, 웹승인화면글보이나 } from './helpers/web-login.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_LOGIN_021 = defineCase({
  tcId: 'MDA-FN-LOGIN-021',
  name: '앱 안 브라우저 창 정지된 계정으로 웹 로그인 시 앱 안 브라우저 창에 웹 [암호 및 보안] 화면이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 앱 안 브라우저 창에 웹 [암호 및 보안] 화면이 노출된다)',
  precondition: ['로그인 경로 [돌아오신 것을 환영합니다] 화면', '[다음] 선택 후 앱 안 브라우저 창 진입 상태', '정지된 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    secondId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    secondPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-192',
  name: '로그인 경로 — 정지된 두 번째 사용자로 웹 로그인해 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_021],
});

test(procedure, async ({ driver, params, admin }) => {
  const 둘째 = 계정꺼내기(params.secondId, params.secondPassword);

  await test.cleanup('두 번째 사용자 정지 해제', async () => {
    await 계정조치풀기(admin, 사용자명(둘째.아이디));
  });

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_LOGIN_021, async () => {
    await test.step('관리 API 로 두 번째 사용자 계정 정지', async () => {
      const 상태 = await 계정조치하기(admin, 사용자명(둘째.아이디), 'suspend');
      await verify('정지된 계정', 상태.suspended, true, { blocker: true });
    });
    await test.step('정지된 계정으로 웹 로그인', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('로그인 경로 [돌아오신 것을 환영합니다] 화면', await new 서버고르기화면(driver).로그인경로떴나(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      await verify('[다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 웹로그인넣기(driver, 둘째);
      await verify('앱 안 브라우저 창에 웹 [암호 및 보안] 화면이 노출된다', await 웹승인화면글보이나(driver, '암호 및 보안', 15_000), true);
      await verify('앱 화면으로 돌아오지 않는다', await 앱메인화면떴나(driver, 10_000), false);
    });
  });
});
