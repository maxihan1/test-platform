import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정설정열기, 토큰계정응답코드, 확인창있으면누르기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_ACCOUNT_003 = defineCase({
  tcId: 'MDA-FN-ACCOUNT-003',
  name: '[계정 설정] 화면 로그아웃 확인 팝업 [로그아웃] 선택 시 시작 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 로그인 계정 1개; [계정 설정] 화면'],
  params: z.object({
    loginId: z.string().describe('빈 계정 아이디').optional().meta({ secret: true, account: '빈 계정' }),
    loginPassword: z.string().describe('빈 계정 비밀번호').optional().meta({ secret: true, account: '빈 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-166',
  name: '빈 계정으로 로그아웃해 시작 화면으로 돌아가고 토큰이 폐기되는지 본다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_ACCOUNT_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 계정설정 = new 계정설정화면(driver);

  await test.cleanup('치울 것 없음(다음 실행은 로그인된 채 켜기로 다시 들어온다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_ACCOUNT_003, async () => {
    await test.step('로그아웃 확인 팝업 [로그아웃] 선택', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기('로그아웃');
      await 계정설정.로그아웃누르기();
      await 확인창있으면누르기(driver, 10_000);
      await verify('시작 화면으로 이동한다', await new 시작화면(driver).떴나(), true);
      await verify('로그아웃 전 토큰으로 부른 계정 API 가 401 응답을 받는다', await 토큰계정응답코드(회원.아이디, 회원.암호), 401);
    });
  });
});
