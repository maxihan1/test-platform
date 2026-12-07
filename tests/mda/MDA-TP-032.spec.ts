import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_NETERR_005 = defineCase({
  tcId: 'MDA-FN-NETERR-005',
  name: '[홈] 화면 토큰 폐기 뒤 홈 탭 아래로 당겨 새로고침 시 "액세스 토큰이 삭제되었습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태; 관리자가 두 번째 사용자 암호를 초기화한 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 테스트 계정 없음 — 관리자 계정은 웹 로그인이 2단계 인증 화면에 머물러 토큰을 못 받는다',
  params: z.object({
    loginId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    loginPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-032',
  name: '토큰 폐기 — 관리자가 암호를 초기화한 계정으로 화면을 새로고침한다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_NETERR_005],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('바꾼 것 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NETERR_005, async () => {
    await test.step('토큰 폐기 뒤 홈 탭 아래로 당겨 새로고침', async () => {
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('"액세스 토큰이 삭제되었습니다." 문구가 노출된다', await 홈.오류문구읽기(), '액세스 토큰이 삭제되었습니다.');
    });
  });
});
