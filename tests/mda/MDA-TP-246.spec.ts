import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';
import { 웹으로로그인하기 } from './helpers/web-login.helper.js';
import { 계정스팸신고하기 } from './helpers/report-flow.helper.js';


import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 목록에글자보일때까지, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_NOTI_029 = defineCase({
  tcId: 'MDA-FN-NOTI-029',
  name: '신고 직후 [알림] 화면 새로고침 시 "reported" 신고 알림이 표시되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(Test timeout of 120000ms exceeded.)',
  precondition: ['두 번째 사용자가 시드 spam_shop 을 신고한 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-246',
  name: '두 번째 사용자가 다른 디바이스에서 spam_shop 을 신고한 뒤 일반 회원 알림을 새로고침한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '두 번째 사용자가 다른 디바이스에 로그인한 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  devices: 2,
  cases: [FN_NOTI_029],
});

test(procedure, async ({ driver, driver2, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);

  await test.cleanup('치울 것 없음(보낸 신고는 서버에 남는다)', async () => {
    await Promise.resolve();
  });

  await test.step('일반 회원 홈 화면과 두 번째 사용자 디바이스 홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
    await 웹으로로그인하기(driver2, 둘째);
    await verify('두 번째 사용자가 다른 디바이스에 로그인한 상태', await new 홈화면(driver2).떴나(), true, { blocker: true });
  });

  await test.case(FN_NOTI_029, async () => {
    await test.step('두 번째 사용자 디바이스에서 spam_shop 스팸 신고', async () => {
      const 신고됨 = await 계정스팸신고하기(driver2, 'spam_shop');
      await verify('두 번째 사용자가 시드 spam_shop 을 신고한 상태', 신고됨, true, { blocker: true });
      await 탭줄로돌아가기(driver2);
    });
    await test.step('신고 직후 [알림] 화면 새로고침', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열고탭줄보이기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.맨위로굴리기();
      await verify('"reported" 신고 알림이 표시되지 않는다', await 목록에글자보일때까지(driver, 'reported', () => 알림.당겨서새로고침(), 35_000), false);
    });
  });
});
