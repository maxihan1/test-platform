import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 앞앱떴나, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 앱이권한을요청하나 } from './helpers/system.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 홈화면 } from './pages/home.page.js';

const FN_PERM_011 = defineCase({
  tcId: 'MDA-FN-PERM-011',
  name: '[둘러보기] 화면 [QR 코드 스캔] 아이콘 선택 시 앱의 카메라 권한 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['Google Play 서비스 설치 디바이스', '[둘러보기] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_PERM_013 = defineCase({
  tcId: 'MDA-FN-PERM-013',
  name: '디바이스 [앱 정보] 화면 [권한] 진입 시 카메라 권한 항목이 표시되지 않는다',
  platforms: ['android'],
  precondition: [],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-238',
  name: '권한 — QR 스캔 버튼을 눌러 스캐너가 뜨는지 보고 앱이 카메라 · 마이크 · 위치 권한을 요청하는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_011, FN_PERM_013],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘러보기 = new 둘러보기화면(driver);

  await test.cleanup('치울 것 없음 — 스캐너를 닫고 앱으로 돌아온다', async () => {
    await driver.activateApp(꾸러미);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_PERM_011, async () => {
    await test.step('[QR 코드 스캔] 아이콘 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 둘러보기.열기();
      await verify('[둘러보기] 화면', await 둘러보기.떴나(), true, { blocker: true });
      await verify('[둘러보기] 화면 [QR 코드 스캔] 아이콘이 노출된다', await 둘러보기.QR보이나(), true, { blocker: true });
      await verify('Google Play 서비스 설치 디바이스', await driver.isAppInstalled('com.google.android.gms'), true, { blocker: true });
      await 둘러보기.QR누르기();
      await verify('앱의 카메라 권한 창이 노출되지 않는다', await 권한창떴나(driver, 5_000), false);
      await verify('Google Play 서비스 스캐너 화면이 노출된다', await 앞앱떴나(driver, 'com.google.android.gms'), true);
      await driver.back();
      await driver.activateApp(꾸러미);
    });
  });

  await test.case(FN_PERM_013, async () => {
    await test.step('디바이스 [앱 정보] 화면 [권한] 진입', async () => {
      await verify('시험 대상 앱이 디바이스에 설치되어 있다', await driver.isAppInstalled(꾸러미), true, { blocker: true });
      await verify('카메라 권한 항목이 표시되지 않는다', await 앱이권한을요청하나(driver, 'android.permission.CAMERA'), false);
      await verify('마이크 권한 항목이 표시되지 않는다', await 앱이권한을요청하나(driver, 'android.permission.RECORD_AUDIO'), false);
      await verify('위치 권한 항목이 표시되지 않는다', await 앱이권한을요청하나(driver, 'android.permission.ACCESS_FINE_LOCATION'), false);
    });
  });
});
