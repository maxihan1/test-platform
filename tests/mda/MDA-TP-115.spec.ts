import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 설정에서로그아웃하기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_TAB_008 = defineCase({
  tcId: 'MDA-FN-TAB-008',
  name: '[홈] 화면 계정 1건인 채 앱 실행 시 하단 탭이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 앱 계정 1건'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_TAB_007 = defineCase({
  tcId: 'MDA-FN-TAB-007',
  name: '[홈] 화면 [설정] 화면에서 로그아웃 선택 시 하단 탭 대신 [시작] 화면이 노출된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['일반 회원 로그인 상태; 앱 계정 1건'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-115',
  name: '로그인한 채 켜 하단 탭을 보고 로그아웃해 하단 탭이 사라지는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_TAB_008, FN_TAB_007],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 다음 실행은 로그인된 채 켜기로 다시 로그인한다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_TAB_008, async () => {
    await test.step('계정 1건인 채 앱 실행', async () => {
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 앱다시켜기(driver, 꾸러미);
      await 홈.떴나(30_000);
      await verify('하단 탭이 노출된다', await 홈.탭.보이나('홈'), true);
    });
  });

  await test.case(FN_TAB_007, async () => {
    await test.step('[설정] 화면에서 로그아웃 선택', async () => {
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 설정에서로그아웃하기(driver, 회원.아이디);
      await verify('하단 탭 대신 [시작] 화면이 노출된다', await new 시작화면(driver).떴나(), true);
    });
  });
});
