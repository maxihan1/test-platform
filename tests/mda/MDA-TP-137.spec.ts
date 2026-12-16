import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의알림종되돌리기, 남의프로필열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_014 = defineCase({
  tcId: 'MDA-UI-PROFILE-014',
  name: '[알림 종] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 daily_woo 팔로우 상태', '일반 회원 로그인 상태; 일반 회원이 시드 fan_ryu 팔로우 안 함 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-137',
  name: '팔로우한 계정의 알림 종을 켰다 끈다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_014],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('daily_woo 알림 종 끄기', async () => {
    await 남의알림종되돌리기(driver, 'daily_woo');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_014, async () => {
    await test.step('daily_woo 프로필 진입', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[알림 종] 버튼이 노출된다', await 프로필.알림종보이나(10_000), true);
    });
    await test.step('fan_ryu 프로필 진입', async () => {
      await 남의프로필열기(driver, 'fan_ryu');
      await verify('fan_ryu 프로필 [동작] 버튼이 노출된다', (await 프로필.동작버튼글읽기()) !== '', true);
      await verify('[알림 종] 버튼이 노출되지 않는다', await 프로필.알림종보이나(0), false);
    });
  });
});
