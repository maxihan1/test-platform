import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록에글자보일때까지, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림제외조건창 } from './pages/notification-policy.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_NOTI_019 = defineCase({
  tcId: 'MDA-UI-NOTI-019',
  name: '신고 알림에 "reported" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['관리자 로그인 상태; 두 번째 사용자가 시드 spam_shop 을 신고한 상태', '관리자 로그인 상태; tc_signup 으로 시작하는 계정이 가입한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({
    loginId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    loginPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: null,
});

const FN_NOTI_011 = defineCase({
  tcId: 'MDA-FN-NOTI-011',
  name: '[알림] 화면 신고 직후 관리자 [알림] 화면 새로고침 시 "reported" 신고 알림이 표시된다',
  platforms: ['android'],
  precondition: ['관리자 로그인 상태; 두 번째 사용자가 시드 spam_shop 을 신고한 상태'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

const FN_NOTI_016 = defineCase({
  tcId: 'MDA-FN-NOTI-016',
  name: '[알림 제외 조건] 화면 관리자 [알림 제외 조건…] 창 맨 아래로 스크롤 시 "Admin notifications" 구간이 노출된다',
  platforms: ['android'],
  precondition: ['관리자 로그인 상태; 운영 권한이 있는 관리자 계정'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-053',
  name: '관리자 계정으로 신고 · 가입 알림을 보고 알림 제외 조건의 운영 구간을 본다',
  platforms: ['android'],
  precondition: ['관리자 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_NOTI_019, FN_NOTI_011, FN_NOTI_016],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 알림 = new 알림화면(driver);
  const 창 = new 알림제외조건창(driver);

  await test.cleanup('치울 것 없음 — 관리자 알림을 보기만 한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTI_019, async () => {
    await test.step('[알림] 화면의 신고 알림까지 스크롤', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('신고 알림에 "reported" 문구가 노출된다', await 알림.알림뜰때까지('reported'), true);
    });
    await test.step('[알림] 화면의 가입 알림까지 스크롤', async () => {
      await verify('가입 알림에 "signed up" 문구가 노출된다', await 알림.알림뜰때까지('signed up'), true);
    });
    await test.step('신고 알림 선택', async () => {
      await 알림.알림뜰때까지('reported');
      await 알림.알림줄누르기('reported');
      await verify('신고 알림 계정의 [프로필] 화면으로 이동한다', await new 프로필화면(driver).떴나(), true);
    });
  });

  await test.case(FN_NOTI_011, async () => {
    await test.step('신고 직후 관리자 [알림] 화면 새로고침', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('"reported" 신고 알림이 표시된다', await 목록에글자보일때까지(driver, 'reported', () => 알림.당겨서새로고침()), true);
    });
  });

  await test.case(FN_NOTI_016, async () => {
    await test.step('관리자 [알림 제외 조건…] 창 맨 아래로 스크롤', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열기();
      await 알림.제외조건누르기();
      await verify('[알림 제외 조건] 화면이 노출된다', await 창.떴나(), true, { blocker: true });
      await 창.아래로굴리기();
      await verify('"Admin notifications" 구간이 노출된다', (await 창.창글자들()).some((글) => 글.includes('Admin notifications')), true);
      await verify('[Admin reports] 체크박스가 노출된다', await 창.조건보이나('Admin reports'), true);
      await verify('[Account signups] 체크박스가 노출된다', await 창.조건보이나('Account signups'), true);
      await driver.back();
    });
  });
});
