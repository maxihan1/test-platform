import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_START_010 = defineCase({
  tcId: 'MDA-FN-START-010',
  name: '두 계정이 있는 채 앱 실행 시 두 번째 사용자의 [홈] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원과 두 번째 사용자 두 계정 로그인 상태; 마지막 사용 계정 두 번째 사용자'],
  held: '보류 — 다른 앱 로그인 — 두 번째 계정을 앱에 더하려면 Chrome 웹 로그인을 거쳐야 한다',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-113',
  name: '두 계정으로 로그인한 채 앱을 켜 마지막 계정 홈을 본다',
  platforms: ['android'],
  precondition: ['일반 회원과 두 번째 사용자 두 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_START_010],
});

test(procedure, async ({ driver, params }) => {
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 앱을 다시 켜기만 한다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_START_010, async () => {
    await test.step('두 계정이 있는 채 앱 실행', async () => {
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 앱다시켜기(driver, 꾸러미);
      await 홈에들어가기(driver);
      const 프로필 = new 프로필화면(driver);
      await 프로필.내프로필열기();
      await verify('두 번째 사용자의 [홈] 화면이 노출된다', (await 프로필.계정이름읽기()).includes(사용자명(둘째.아이디)), true);
    });
  });
});
