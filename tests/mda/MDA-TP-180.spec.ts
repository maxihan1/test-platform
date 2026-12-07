import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 앞앱떴나, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 앱으로돌아오기 } from './helpers/system.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';

const FN_PERM_008 = defineCase({
  tcId: 'MDA-FN-PERM-008',
  name: '[둘러보기] 화면 [QR 코드 스캔] 아이콘 선택 시 앱의 카메라 권한 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Google Play 서비스 설치 디바이스; [둘러보기] 화면'],
  held: '보류 — 디바이스 실행 내내 Fail(앱으로 돌아온 뒤 15000ms 안에 「id=org.joinmastodon.android:id/search_text」가 안 보인다) (해 본 것: 20261206100413091-알림-팔로우요청-QR.json · 팔로우 요청 알림 보고 아바타 누르기 1번 · req_yoon 팔로우 버튼 누르기 1번(두 번째 사용자 대신) · QR 코드 스캔 누르기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_PERM_007 = defineCase({
  tcId: 'MDA-FN-PERM-007',
  name: '디바이스 [앱 정보] 화면 [권한] 진입 시 카메라 권한 항목이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  held: '보류 — 디바이스 [앱 정보] 권한 화면을 여는 kit 도구가 없다. 알림창 설정 버튼은 디바이스 설정 첫 화면으로 간다 (해 본 것: 20261205111504695-디바이스설정앱알림.json · 알림창 설정 버튼 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-180',
  name: '앱 정보 권한 목록과 QR 스캔을 열어 앱이 요청하는 권한을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_008, FN_PERM_007],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘러보기 = new 둘러보기화면(driver);

  await test.cleanup('치울 것 없음 — 스캐너 화면은 닫고 앱으로 돌아온다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PERM_008, async () => {
    await test.step('[QR 코드 스캔] 아이콘 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 둘러보기.열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.QR보이나(), true, { blocker: true });
      await 둘러보기.QR누르기();
      await verify('앱의 카메라 권한 창이 노출되지 않는다', await 권한창떴나(driver, 5_000), false);
      await verify('Google Play 서비스 스캐너 화면이 노출된다', await 앞앱떴나(driver, 'com.google.android.gms'), true);
      await driver.back();
      if ((await driver.getCurrentPackage()) !== 꾸러미) await 앱으로돌아오기(driver, 둘러보기화면.검색창);
    });
  });

  await test.case(FN_PERM_007, async () => {
    await test.step('디바이스 [앱 정보] 화면 [권한] 진입', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('카메라 권한 항목이 표시되지 않는다', false, true);
      await verify('마이크 권한 항목이 표시되지 않는다', false, true);
      await verify('위치 권한 항목이 표시되지 않는다', false, true);
    });
  });
});
