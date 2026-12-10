import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 앱메인화면떴나 } from './helpers/invite-onboard.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 앱안브라우저떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 웹로그인넣기, 웹승인누르기, 웹승인화면글보이나 } from './helpers/web-login.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_LOGIN_023 = defineCase({
  tcId: 'MDA-FN-LOGIN-023',
  name: '앱 안 브라우저 창 이메일 확인 대기 계정으로 웹 로그인 시 앱 화면으로 돌아오지 않는다',
  platforms: ['android'],
  precondition: ['로그인 경로 [다음] 선택 후 앱 안 브라우저 창 진입 상태'],
  params: z.object({
    waitId: z.string().describe('이메일 확인 대기 계정 아이디').optional().meta({ secret: true, account: '일회용 · 이메일 확인 대기' }),
    waitPassword: z.string().describe('이메일 확인 대기 계정 비밀번호').optional().meta({ secret: true, account: '일회용 · 이메일 확인 대기' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-193',
  name: '로그인 경로 — 이메일 확인을 기다리는 계정으로 웹 로그인해 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_LOGIN_023],
});

test(procedure, async ({ driver, params }) => {
  await test.cleanup('치울 것 없음 — 웹 로그인까지만 한다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_LOGIN_023, async () => {
    await test.step('이메일 확인 대기 계정으로 웹 로그인', async () => {
      await 서버고르기맞추기(driver, '로그인');
      await verify('[서버 고르기] 화면이 노출된다', await new 서버고르기화면(driver).로그인경로떴나(), true, { blocker: true });
      await 로그인서버고르고다음(driver, 'mastodon.maxihan.com');
      await verify('로그인 경로 [다음] 선택 후 앱 안 브라우저 창 진입 상태', await 앱안브라우저떴나(driver), true, { blocker: true });
      await 웹로그인넣기(driver, 계정꺼내기(params.waitId, params.waitPassword));
      if (await 웹승인화면글보이나(driver, '승인', 10_000)) await 웹승인누르기(driver);
      await verify('앱 화면으로 돌아오지 않는다', await 앱메인화면떴나(driver, 10_000), false);
      await driver.activateApp(꾸러미);
    });
  });
});
