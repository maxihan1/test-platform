import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 사라질때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자 } from './helpers/app.helper.js';
import { 계정설정열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 설정줄누르기 } from './helpers/system.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 홈화면 } from './pages/home.page.js';

const 전환줄 = '이 계정으로 전환';

async function 눌러서다른화면으로가나(driver: AppDriver, 누를줄: string): Promise<boolean> {
  const 남을줄 = 목록안글자(전환줄);
  if (!(await 뜰때까지(driver, 남을줄, 5_000))) return true;
  await 설정줄누르기(driver, 누를줄);
  return await 사라질때까지(driver, 남을줄, 5_000);
}

const FN_ACCOUNT_004 = defineCase({
  tcId: 'MDA-FN-ACCOUNT-004',
  name: '[계정 설정] 화면 [이 계정으로 전환]까지 스크롤 시 [이 계정으로 전환] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 [계정 설정] 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-229',
  name: '계정 설정에서 지금 계정의 전환 버튼을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_ACCOUNT_004],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 계정설정 = new 계정설정화면(driver);

  await test.cleanup('치울 것 없음 — 화면만 본다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_ACCOUNT_004, async () => {
    await test.step('[계정 설정] 화면 [이 계정으로 전환]까지 스크롤', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('일반 회원 [계정 설정] 화면', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기(전환줄);
      await verify('[이 계정으로 전환] 버튼이 비활성화된다', await 눌러서다른화면으로가나(driver, 전환줄), false);
    });
  });
});
