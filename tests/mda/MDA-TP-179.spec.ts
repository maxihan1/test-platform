import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 권한창답하기, 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림설정화면 } from './pages/notification-settings.page.js';
import { 알림화면 } from './pages/notifications.page.js';

const FN_PERM_009 = defineCase({
  tcId: 'MDA-FN-PERM-009',
  name: '[알림] 화면 알림 권한 창에서 두 번 거부 후 앱 다시 켜기 시 알림 권한 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 미허용 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(Test timeout of 120000ms exceeded.) (해 본 것: 20261206030708135-알림권한-두번거부.json · 20261206030931564-알림권한-두번째거부.json · 알림 권한 창 허용 안함 2번 뒤 앱 다시 켜기 1번)',
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-179',
  name: '알림 권한 창에서 두 번 거부한 뒤 앱을 다시 켜 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_009],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 알림 = new 알림화면(driver);
  const 설정 = new 알림설정화면(driver);
  const 알림권한 = 'android.permission.POST_NOTIFICATIONS';

  const 권한창부르고거부 = async (): Promise<void> => {
    await 홈.떴나(30_000);
    await 홈으로(driver);
    await 설정.홈에서열기(회원.아이디);
    await 설정.일시중지스위치누르기();
    await 권한창답하기(driver, '거부', 8_000);
    if (await 설정.창떴나(2_000)) await 설정.창닫기();
  };

  await test.cleanup('치울 것 없음 — 알림 권한은 구간이 끝나면 kit 이 되돌린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PERM_009, async () => {
    await test.step('알림 권한 창에서 두 번 거부 후 앱 다시 켜기', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 권한창부르고거부();
        await 권한창부르고거부();
        await 앱다시켜기(driver, 꾸러미);
        const 권한창 = await 권한창떴나(driver, 8_000);
        if (권한창) await 권한창답하기(driver, '거부', 2_000);
        await 홈.떴나(30_000);
        await 탭줄로돌아가기(driver);
        await 알림.열기();
        await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
        await verify('알림 권한 창이 노출되지 않는다', 권한창, false);
      });
      await 홈.떴나(30_000);
    });
  });
});
