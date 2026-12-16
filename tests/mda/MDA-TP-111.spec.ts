import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_HOME_004 = defineCase({
  tcId: 'MDA-FN-HOME-004',
  name: '[홈] 화면 알림 권한 허용된 채 앱 실행 시 알림 권한 요청 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 허용 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-111',
  name: '알림 권한을 허용한 채 앱을 켠다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_004],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_004, async () => {
    await test.step('알림 권한 허용된 채 앱 실행', async () => {
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 권한상태에서(driver, { 준다: ['android.permission.POST_NOTIFICATIONS'] }, async () => {
        await 앱다시켜기(driver, 꾸러미);
        await verify('알림 권한 요청 창이 노출되지 않는다', await 권한창떴나(driver, 8_000), false);
        await 홈.떴나(30_000);
      });
    });
  });
});
