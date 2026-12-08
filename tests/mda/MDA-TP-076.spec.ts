import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기, 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_STORE_005 = defineCase({
  tcId: 'MDA-FN-STORE-005',
  name: '[첫 화면] 화면 앱 데이터 지우기 후 앱 시작 시 로그인 첫 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 로그인된 앱'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-076',
  name: '앱 데이터를 지우고 앱을 켜서 로그인 첫 화면이 나오는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_STORE_005],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);

  await test.cleanup('치울 것 없음 — 앱 데이터만 지운다(다음 프로시저는 로그인된 채 켜기로 다시 들어간다)', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_STORE_005, async () => {
    await test.step('앱 데이터 지우기 후 앱 시작', async () => {
      await verify('[홈] 화면에 로그인된 앱이 노출된다', await new 홈화면(driver).떴나(), true, { blocker: true });
      await 앱비우기(driver);
      const 첫화면 = await 움직이는화면에서(driver, async () => new 시작화면(driver).떴나(30_000));
      await verify('로그인 첫 화면이 노출된다', 첫화면, true);
    });
  });
});
