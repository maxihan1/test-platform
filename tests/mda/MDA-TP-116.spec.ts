import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_LOGIN_011 = defineCase({
  tcId: 'MDA-FN-LOGIN-011',
  name: '[홈] 화면 홈 당겨서 새로고침 시 "Your login is currently disabled" 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 두 번째 사용자를 정지한 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({
    loginId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    loginPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-116',
  name: '정지된 두 번째 사용자로 홈을 새로고침한다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_LOGIN_011],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 두 번째 사용자 정지 풀기는 관리자 계정이 맡는다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_LOGIN_011, async () => {
    await test.step('홈 당겨서 새로고침', async () => {
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('"Your login is currently disabled" 오류 문구가 노출된다', (await 홈.오류문구읽기()).includes('Your login is currently disabled'), true);
    });
  });
});
