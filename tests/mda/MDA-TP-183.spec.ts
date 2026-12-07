import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 시작화면열기, 홈에들어가기 } from './helpers/start.helper.js';
import { 크롬떴나 } from './helpers/system.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_PERM_003 = defineCase({
  tcId: 'MDA-FN-PERM-003',
  name: '[서버 고르기] 화면 사용자 인증서 서버 주소 입력 후 [다음] 선택 시 인증서 오류 없이 서버 로그인 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['사용자 인증서로 서명한 HTTPS 시험 서버; 디바이스에 사용자 인증서 설치 상태; 서버 고르기 화면'],
  held: '보류 — 사용자 인증서로 서명한 시험 서버 없음 (해 본 것: 20261205105147834-서버칸401서버.json · 로그인 경로 서버 입력 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    인증서서버: z.string().describe('사용자 인증서로 서명한 HTTPS 시험 서버 주소'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-183',
  name: '사용자 인증서로 서명한 서버에 접속해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_003],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 서버고르기 = new 서버고르기화면(driver);

  await test.cleanup('치울 것 없음 — 앱 데이터는 다음 프로시저의 로그인된 채 켜기가 되살린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PERM_003, async ({ params: 입력 }) => {
    await test.step('사용자 인증서 서버 주소 입력 후 [다음] 선택', async () => {
      await 시작화면열기(driver);
      await new 시작화면(driver).로그인열기();
      await verify('[서버 고르기] 화면이 노출된다', await 서버고르기.로그인경로떴나(), true, { blocker: true });
      await 서버고르기.서버칸적기(입력.인증서서버);
      await 서버고르기.다음누르기();
      await verify('인증서 오류 없이 서버 로그인 화면으로 이동한다', await 크롬떴나(driver), true);
    });
  });
});
