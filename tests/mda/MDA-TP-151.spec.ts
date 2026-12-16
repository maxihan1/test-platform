import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭화면으로 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 검색입력화면 } from './pages/search.page.js';

const UI_EXPLORE_001 = defineCase({
  tcId: 'MDA-UI-EXPLORE-001',
  name: '[Mastodon에서 찾아보기] 검색창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '일반 회원 로그인 상태; [둘러보기] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});
const FN_EXPLORE_002 = defineCase({
  tcId: 'MDA-FN-EXPLORE-002',
  name: '[둘러보기] 화면 Google Play 서비스가 있는 디바이스에서 [둘러보기] 탭 진입 시 [QR 코드 스캔] 아이콘이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Google Play 서비스 설치 디바이스'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});
export const procedure = defineProcedure({
  procId: 'MDA-TP-151',
  name: '둘러보기 검색창과 QR 아이콘을 보고 검색 입력 화면으로 들어간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_EXPLORE_001, FN_EXPLORE_002],
});

test(procedure, async ({ driver }) => {
  const 둘러보기 = new 둘러보기화면(driver);
  const 검색 = new 검색입력화면(driver);

  await test.cleanup('치울 것 없음(둘러보기와 검색 입력 화면을 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_EXPLORE_001, async () => {
    await test.step('하단 [둘러보기] 탭 선택', async () => {
      await 탭화면으로(driver);
      await 둘러보기.열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await verify('[Mastodon에서 찾아보기] 검색창이 노출된다', await 둘러보기.검색창보이나(), true);
    });
    await test.step('[Mastodon에서 찾아보기] 검색창 선택', async () => {
      await 둘러보기.검색창누르기();
      await verify('검색 입력 화면으로 이동한다', await 검색.떴나(), true);
    });
  });

  await test.case(FN_EXPLORE_002, async () => {
    await test.step('Google Play 서비스가 있는 디바이스에서 [둘러보기] 탭 진입', async () => {
      await 탭화면으로(driver);
      await 둘러보기.열기();
      await verify('[둘러보기] 화면이 노출된다', await 둘러보기.떴나(), true, { blocker: true });
      await verify('[QR 코드 스캔] 아이콘이 노출된다', await 둘러보기.QR보이나(), true);
    });
  });
});
