import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 앱닫혔나, 첫사용안내열기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈피드꾸미기화면 } from './pages/onboarding-follow.page.js';

const UI_ONBOARD_007 = defineCase({
  tcId: 'MDA-UI-ONBOARD-007',
  name: '추천 계정 목록 영역이 노출된다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({
    loginId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    loginPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const FN_ONBOARD_023 = defineCase({
  tcId: 'MDA-FN-ONBOARD-023',
  name: '[내게 맞는 홈 피드 꾸미기] 화면 [내게 맞는 홈 피드 꾸미기] 화면에서 기기 뒤로 가기 선택 시 앱이 닫힌다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태; [내게 맞는 홈 피드 꾸미기] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-120',
  name: '첫 사용 안내에서 모두 팔로우로 넘어간 뒤 뒤로 가기로 앱을 닫는다',
  platforms: ['android'],
  precondition: ['가입 직후 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_ONBOARD_007, FN_ONBOARD_023],
});

test(procedure, async ({ driver }) => {
  const 꾸미기 = new 홈피드꾸미기화면(driver);

  await test.cleanup('치울 것 없음 — 서버에 추천 계정이 없어 모두 팔로우가 팔로우를 만들지 않는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ONBOARD_007, async () => {
    await test.step('추천 계정 목록 영역 다시 진입', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await verify('추천 계정 목록 영역이 노출된다', await 꾸미기.목록보이나(), true);
    });
  });

  await test.case(FN_ONBOARD_023, async () => {
    await test.step('[내게 맞는 홈 피드 꾸미기] 화면에서 기기 뒤로 가기 선택', async () => {
      await 첫사용안내열기(driver);
      await verify('[내게 맞는 홈 피드 꾸미기] 화면이 노출된다', await 꾸미기.떴나(), true, { blocker: true });
      await driver.back();
      await verify('앱이 닫힌다', await 앱닫혔나(driver), true);
    });
  });
});
