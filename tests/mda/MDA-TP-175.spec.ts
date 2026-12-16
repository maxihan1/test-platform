import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정전환시트 } from './pages/account-switcher.page.js';
import { 시작화면 } from './pages/start.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_MULTI_004 = defineCase({
  tcId: 'MDA-FN-MULTI-004',
  name: '[계정 전환 시트] 화면 [모든 계정 로그아웃하기] 확인 팝업 [로그아웃] 선택 시 시작 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태; 계정 전환 시트'],
  params: z.object({
    loginId: z.string().describe('빈 계정 아이디').optional().meta({ secret: true, account: '빈 계정' }),
    loginPassword: z.string().describe('빈 계정 비밀번호').optional().meta({ secret: true, account: '빈 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-175',
  name: '빈 계정으로 모든 계정에서 로그아웃해 시작 화면으로 돌아간다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_MULTI_004],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 전환 = new 계정전환시트(driver);

  await test.cleanup('치울 것 없음 — 빈 계정 로그아웃은 다음 실행의 로그인된 채 켜기가 되살린다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_MULTI_004, async () => {
    await test.step('[모든 계정 로그아웃하기] 확인 팝업 [로그아웃] 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 전환.프로필탭에서열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await 전환.모두로그아웃누르기();
      await new 글메뉴(driver).확인창확인누르기();
      await verify('시작 화면으로 이동한다', await new 시작화면(driver).떴나(), true);
    });
  });
});
