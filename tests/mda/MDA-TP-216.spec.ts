import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 맨위알림에글자뜰때까지 } from './helpers/noti-profile.helper.js';
import { 웹으로로그인하기 } from './helpers/web-login.helper.js';
import { 계정스팸신고하기 } from './helpers/report-flow.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_NOTI_033 = defineCase({
  tcId: 'MDA-UI-NOTI-033',
  name: '신고 알림에 "reported" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  precondition: ['두 번째 사용자가 시드 spam_shop 을 신고한 상태', 'tc_signup 으로 시작하는 계정이 가입한 상태'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_028 = defineCase({
  tcId: 'MDA-FN-NOTI-028',
  name: '신고 직후 관리자 [알림] 화면 새로고침 시 "reported" 신고 알림이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  precondition: ['두 번째 사용자가 시드 spam_shop 을 신고한 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-216',
  name: '두 번째 사용자가 다른 디바이스에서 spam_shop 을 신고한 뒤 관리자 알림에서 신고 · 가입 알림을 본다',
  platforms: ['android'],
  precondition: ['관리자 로그인 상태', '두 번째 사용자가 다른 디바이스에 로그인한 상태'],
  launchIntent: 로그인된채켜기('adminId', 'adminPassword'),
  keepAppData: true,
  devices: 2,
  cases: [FN_NOTI_028, UI_NOTI_033],
});

test(procedure, async ({ driver, driver2, params }) => {
  계정꺼내기(params.adminId, params.adminPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 신고대상 = 'spam_shop';

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.맨위로굴리기();
  };
  const 둘째폰에서신고 = async (): Promise<boolean> => {
    const 신고됨 = await 계정스팸신고하기(driver2, 신고대상);
    await 탭줄로돌아가기(driver2);
    return 신고됨;
  };

  await test.cleanup('치울 것 없음(보낸 신고는 서버에 남는다)', async () => {
    await Promise.resolve();
  });

  await test.step('관리자 홈 화면과 두 번째 사용자 디바이스 홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('관리자 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
    await 웹으로로그인하기(driver2, 둘째);
    await verify('두 번째 사용자가 다른 디바이스에 로그인한 상태', await new 홈화면(driver2).떴나(), true, { blocker: true });
  });

  await test.case(FN_NOTI_028, async () => {
    await test.step('두 번째 사용자 디바이스에서 spam_shop 다시 스팸 신고', async () => {
      await verify('두 번째 사용자가 시드 spam_shop 을 신고한 상태', await 둘째폰에서신고(), true, { blocker: true });
    });
    await test.step('신고 직후 관리자 [알림] 화면 새로고침', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await verify('"reported" 신고 알림이 표시된다', await 맨위알림에글자뜰때까지(driver, 'reported'), true);
    });
  });

  await test.case(UI_NOTI_033, async () => {
    await test.step('두 번째 사용자 디바이스에서 spam_shop 스팸 신고', async () => {
      await verify('두 번째 사용자가 시드 spam_shop 을 신고한 상태', await 둘째폰에서신고(), true, { blocker: true });
    });
    await test.step('[알림] 화면의 신고 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.당겨서새로고침();
      await verify('신고 알림에 "reported" 문구가 노출된다', await 알림.알림뜰때까지('reported'), true);
    });
    await test.step('[알림] 화면의 가입 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('가입 알림에 "signed up" 문구가 노출된다', await 알림.알림뜰때까지('signed up', 10), true);
    });
    await test.step('신고 알림 선택', async () => {
      await 알림열기();
      await 알림.알림뜰때까지('reported');
      await 알림.알림줄누르기('reported');
      await verify('신고 알림 계정의 [프로필] 화면으로 이동한다', await 프로필.떴나(), true);
    });
  });
});
