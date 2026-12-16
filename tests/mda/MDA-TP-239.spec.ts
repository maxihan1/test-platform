import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한창답하기, 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 권한창떴나 } from './helpers/push.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_PERM_012 = defineCase({
  tcId: 'MDA-FN-PERM-012',
  name: '[홈] 화면 알림 권한 창에서 두 번 거부 후 앱 다시 켜기 시 알림 권한 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['알림 권한 미허용 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-239',
  name: '알림 권한 창을 두 번 거부하고 앱을 다시 켠다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_PERM_012],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);

  await test.cleanup('치울 것 없음 — 앱 데이터를 지운 채 시작해 거부한 알림 권한은 다음 실행에 남지 않는다', async () => undefined);

  await test.step('로그인된 채 앱 실행', async () => {
    await 권한창떴나(driver, 30_000);
  });

  await test.case(FN_PERM_012, async () => {
    await test.step('알림 권한 창에서 두 번 거부 후 앱 다시 켜기', async () => {
      await verify('알림 권한 미허용 상태', await 권한창떴나(driver, 10_000), true, { blocker: true });
      await 권한창답하기(driver, '거부');
      await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
      await 앱다시켜기(driver, 꾸러미);
      await verify('두 번째 알림 권한 창이 노출된다', await 권한창답하기(driver, '거부', 20_000), true);
      await 앱다시켜기(driver, 꾸러미);
      await verify('알림 권한 창이 노출되지 않는다', await 권한창떴나(driver, 8_000), false);
    });
  });
});
