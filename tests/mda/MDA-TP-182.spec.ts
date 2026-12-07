import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 시작화면열기, 홈에들어가기 } from './helpers/start.helper.js';
import { 크롬떴나 } from './helpers/system.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_PERM_002 = defineCase({
  tcId: 'MDA-FN-PERM-002',
  name: '[서버 고르기] 화면 서버 주소에 http 서버 입력 후 [다음] 선택 시 http 서버에 접속되지 않는다',
  platforms: ['android'],
  precondition: ['평문 http 로만 받는 시험 서버; 서버 고르기 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 평문 http 로만 받는 시험 서버 없음 (해 본 것: 20261205105147834-서버칸401서버.json · 로그인 경로 서버 입력 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    http서버: z.string().describe('평문 http 시험 서버 주소 — http:// 로 시작'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-182',
  name: '평문 http 서버 주소로 접속해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PERM_002],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 서버고르기 = new 서버고르기화면(driver);

  await test.cleanup('치울 것 없음 — 앱 데이터는 다음 프로시저의 로그인된 채 켜기가 되살린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PERM_002, async ({ params: 입력 }) => {
    await test.step('서버 주소에 http 서버 입력 후 [다음] 선택', async () => {
      await 시작화면열기(driver);
      await new 시작화면(driver).로그인열기();
      await verify('[서버 고르기] 화면이 노출된다', await 서버고르기.로그인경로떴나(), true, { blocker: true });
      await 서버고르기.서버칸적기(입력.http서버);
      await 서버고르기.다음누르기();
      await verify('http 서버에 접속되지 않는다', await 크롬떴나(driver, 10_000), false);
    });
  });
});
