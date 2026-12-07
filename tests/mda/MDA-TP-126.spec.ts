import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 수신함떴나 } from './helpers/signup.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 앞글자요소누르기, 앞글자요소상태 } from './helpers/onboarding.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';

const FN_ONBOARD_004 = defineCase({
  tcId: 'MDA-FN-ONBOARD-004',
  name: '[수신함 확인하기] 화면 [재전송] 버튼 선택 후 59초 대기 시 [재전송] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태; [수신함 확인하기] 화면'],
  techniques: ['경계값 분석'],
  held: '보류 — 다른 앱 로그인 — 이메일 확인 대기 계정은 웹이 /auth/setup 으로 보내 로그인 도우미가 토큰을 못 받는다',
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_ONBOARD_005 = defineCase({
  tcId: 'MDA-FN-ONBOARD-005',
  name: '[수신함 확인하기] 화면 2초 더 대기 시 [재전송] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태; [수신함 확인하기] 화면'],
  techniques: ['경계값 분석'],
  held: '보류 — 다른 앱 로그인 — 이메일 확인 대기 계정은 웹이 /auth/setup 으로 보내 로그인 도우미가 토큰을 못 받는다',
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-126',
  name: '이메일 확인 대기 화면에서 재전송을 누르고 60초 앞뒤로 버튼 상태를 본다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태'],
  cases: [FN_ONBOARD_004, FN_ONBOARD_005],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  const 수신함까지가기 = async (초대링크: string): Promise<boolean> => {
    if (await 수신함떴나(driver, 3_000)) return true;
    await 가입양식새로열기(driver, 초대링크);
    await 가입.모두적기(가입값만들기());
    await 가입.다음누르기();
    return 수신함떴나(driver);
  };

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_ONBOARD_004, async ({ params: 값 }) => {
    await test.step('가입 양식을 끝까지 보내 [수신함 확인하기] 화면 진입', async () => {
      await verify('가입 직후 [수신함 확인하기] 화면이 노출된다', await 수신함까지가기(값.초대링크), true, { blocker: true });
    });
    await test.step('[재전송] 버튼 선택 후 59초 대기', async () => {
      await 앞글자요소누르기(driver, '재전송');
      const 켜졌다 = await 될때까지(driver, async () => (await 앞글자요소상태(driver, '재전송', 1_000))?.켜짐 === true, 59_000);
      await verify('[재전송] 버튼이 비활성화된다', 켜졌다, false);
    });
  });

  await test.case(FN_ONBOARD_005, async ({ params: 값 }) => {
    await test.step('[수신함 확인하기] 화면 다시 진입', async () => {
      await verify('가입 직후 [수신함 확인하기] 화면이 노출된다', await 수신함까지가기(값.초대링크), true, { blocker: true });
    });
    await test.step('2초 더 대기', async () => {
      const 켜졌다 = await 될때까지(driver, async () => (await 앞글자요소상태(driver, '재전송', 1_000))?.켜짐 === true, 3_000);
      await verify('[재전송] 버튼이 활성화된다', 켜졌다, true);
    });
  });
});
