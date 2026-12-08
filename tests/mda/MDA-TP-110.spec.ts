import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 권한창답하기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 안드로이드버전 } from './helpers/app.helper.js';
import { 화면글자포함보이나 } from './helpers/onboarding.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 설정화면 } from './pages/settings.page.js';

const FN_HOME_001 = defineCase({
  tcId: 'MDA-FN-HOME-001',
  name: '[홈] 화면 알림 권한 없이 앱 실행 시 알림 권한 요청 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 13 이상 기기; 알림 권한 없음'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_HOME_002 = defineCase({
  tcId: 'MDA-FN-HOME-002',
  name: '[알림] 화면 알림 권한 거부 후 하단 [알림] 탭 선택 시 앱이 꺼지지 않고 [알림] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 뺀 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_003 = defineCase({
  tcId: 'MDA-FN-HOME-003',
  name: '[설정] 화면 알림 항목 선택 시 알림 권한이 필요한 이유 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 뺀 상태; 앱 실행 때 알림 권한 거부함'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-110',
  name: '알림 권한 없이 앱을 켜 권한 창을 보고 거부한 뒤 알림 기능을 쓴다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_001, FN_HOME_002, FN_HOME_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 알림권한 = 'android.permission.POST_NOTIFICATIONS';

  await test.cleanup('치울 것 없음 — 뺀 알림 권한은 구간이 끝나면 되돌아간다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_001, async () => {
    await test.step('알림 권한 없이 앱 실행', async () => {
      await verify('디바이스 Android 버전이 13 이상이다', (await 안드로이드버전(driver)) >= 13, true, { blocker: true });
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await verify('알림 권한 요청 창이 노출된다', await 권한창떴나(driver, 30_000), true);
        await 권한창답하기(driver, '거부');
        await 홈.떴나(30_000);
      });
    });
  });

  await test.case(FN_HOME_002, async () => {
    await test.step('알림 권한 거부 후 하단 [알림] 탭 선택', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        if (await 권한창떴나(driver, 20_000)) await 권한창답하기(driver, '거부');
        await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(30_000), true, { blocker: true });
        await 홈.탭.누르기('알림');
        await verify('앱이 꺼지지 않고 [알림] 화면이 노출된다', await new 알림화면(driver).떴나(), true);
      });
    });
  });

  await test.case(FN_HOME_003, async () => {
    await test.step('[설정] 화면 알림 항목 선택', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        if (await 권한창떴나(driver, 20_000)) await 권한창답하기(driver, '거부');
        await 홈.떴나(30_000);
        const 설정 = new 설정화면(driver);
        await 설정.홈에서열기();
        await 설정.계정줄누르기(회원.아이디);
        const 계정설정 = new 계정설정화면(driver);
        await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
        await 계정설정.항목누르기('알림');
        await verify('알림 권한이 필요한 이유 안내가 노출된다', await 화면글자포함보이나(driver, '어디에서든 업데이트를 확인할 수 있도록 기기 설정에서 알림 켜기', 10_000), true);
      });
    });
  });
});
