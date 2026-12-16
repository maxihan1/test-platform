import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_NOTI_002 = defineCase({
  tcId: 'MDA-FN-NOTI-002',
  name: '[알림] 화면 [멘션] 탭 선택 후 앱 다시 시작 시 [알림] 화면에 [멘션] 탭이 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [알림] 탭 마지막 선택 [모든 것]'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-048',
  name: '알림 탭에서 멘션을 골라 두고 앱을 다시 켠 뒤 그대로인지 보고 다른 계정으로 바꿔 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NOTI_002],
});

test(procedure, async ({ driver }) => {
  const 알림 = new 알림화면(driver);

  await test.cleanup('치울 것 없음 — [알림] 탭은 끝에서 [모든 것]으로 되돌린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NOTI_002, async () => {
    await test.step('[멘션] 탭 선택 후 앱 다시 시작', async () => {
      await 탭줄로돌아가기(driver);
      await 알림.열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.탭누르기('멘션');
      await 앱다시켜기(driver, 꾸러미);
      await 홈에들어가기(driver);
      await 알림.열기();
      await verify('[알림] 화면에 [멘션] 탭이 선택 상태로 표시된다', await 알림.탭선택됐나('멘션'), true);
      await 알림.탭누르기('모든 것');
    });
  });
});
