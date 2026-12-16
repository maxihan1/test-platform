import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 알림정책바꾸기, 알림정책읽기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림제외조건창 } from './pages/notification-policy.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_STORE_006 = defineCase({
  tcId: 'MDA-FN-STORE-006',
  name: '[알림] 화면 웹에서 바꾼 뒤 [알림 제외 조건…] 창 진입 시 [나를 팔로우하지 않는 사람들] 체크박스가 체크 상태로 표시된다',
  platforms: ['android'],
  precondition: ['웹에서 [나를 팔로우하지 않는 사람들] 조건을 필터로 바꾼 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-243',
  name: '서버에서 바꾼 알림 제외 조건이 앱 창에 체크로 보이는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_STORE_006],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 알림 = new 알림화면(driver);
  const 창 = new 알림제외조건창(driver);
  let 처음값 = '';

  await test.cleanup('일반 회원의 [나를 팔로우하지 않는 사람들] 알림 조건을 처음 값으로 복원', async () => {
    if (처음값 !== '') await 알림정책바꾸기(회원, { for_not_followers: 처음값 });
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_STORE_006, async () => {
    await test.step('서버에서 [나를 팔로우하지 않는 사람들] 조건을 필터로 변경', async () => {
      처음값 = (await 알림정책읽기(회원)).for_not_followers;
      const 바뀐값 = await 알림정책바꾸기(회원, { for_not_followers: 'filter' });
      await verify('웹에서 [나를 팔로우하지 않는 사람들] 조건을 필터로 바꾼 상태', 바뀐값.for_not_followers, 'filter', { blocker: true });
    });
    await test.step('웹에서 바꾼 뒤 [알림 제외 조건…] 창 진입', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열고탭줄보이기();
      await 알림.제외조건누르기();
      await verify('[알림 제외 조건…] 창이 노출된다', await 창.떴나(), true, { blocker: true });
      await verify('[나를 팔로우하지 않는 사람들] 체크박스가 체크 상태로 표시된다', await 창.체크됐나('나를 팔로우하지 않는 사람들'), true);
      await driver.back();
    });
  });
});
