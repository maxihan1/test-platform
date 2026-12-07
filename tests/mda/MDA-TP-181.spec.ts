import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_PERM_001 = defineCase({
  tcId: 'MDA-FN-PERM-001',
  name: '[설치] 화면 Android 6.0 디바이스에 앱 설치 시 앱이 설치된다',
  platforms: ['android'],
  precondition: ['Android 6.0(API 23) 디바이스'],
  techniques: ['경계값 분석'],
  held: '보류 — Android 6.0(API 23) 디바이스 없음 (해 본 것: 20261205104417229-설정화면정보.json · 앱 설정 확인 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-181',
  name: 'Android 6.0 디바이스에 앱을 설치한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_001],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);

  await test.cleanup('치울 것 없음 — 설치만 본다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PERM_001, async () => {
    await test.step('Android 6.0 디바이스에 앱 설치', async () => {
      await verify('[설치] 화면이 노출된다', await new 홈화면(driver).떴나(), true, { blocker: true });
      await verify('앱이 설치된다', await driver.isAppInstalled(꾸러미), true);
    });
  });
});
