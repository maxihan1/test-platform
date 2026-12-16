import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한창답하기, 사라질때까지, 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계정줄, 꾸러미, 사용자명, 서버 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 로그인서버고르고다음 } from './helpers/signup.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정으로전환, 계정줄수, 더한계정있으면로그아웃, 두번째계정더하기, 앱에계정있나, 웹승인누르기, 웹승인화면까지로그인, 지금계정사용자명 } from './helpers/web-login.helper.js';
import { 계정전환시트 } from './pages/account-switcher.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 공유받기화면 } from './pages/share-receive.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_018 = defineCase({
  tcId: 'MDA-FN-START-018',
  name: '두 계정이 있는 채 앱 실행 시 두 번째 사용자의 [홈] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원과 두 번째 사용자 두 계정 로그인 상태', '마지막 사용 계정 두 번째 사용자'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    secondId: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    secondPassword: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_SHARE_013 = defineCase({
  tcId: 'MDA-FN-SHARE-013',
  name: '두 계정 로그인 상태에서 딥링크 mastodon://share?text=QA두계정 진입 시 "계정 선택" 창이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 계정 추가 로그인 상태', '[계정 선택] 창'],
  params: z.object({}),
  expected: null,
});

const FN_MULTI_012 = defineCase({
  tcId: 'MDA-FN-MULTI-012',
  name: '[계정 추가]로 일반 회원 다시 로그인 시 계정 전환 시트에 일반 회원 줄이 1개만 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 저장 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-245',
  name: '두 계정이 든 앱을 다시 켜고 공유 딥링크와 같은 계정 다시 더하기를 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_START_018, FN_MULTI_012, FN_SHARE_013],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.secondId, params.secondPassword);
  const 공유 = new 공유받기화면(driver);
  const 계정창과공유화면닫혔나 = async (): Promise<boolean> =>
    (await 사라질때까지(driver, 공유받기화면.계정창제목, 5_000)) && (await 공유.닫혔나());

  await test.cleanup('더한 두 번째 사용자 계정을 앱에서 뺀다', async () => {
    if (!(await 공유.닫혔나(2_000))) await driver.back();
    await 홈에들어가기(driver);
    await 더한계정있으면로그아웃(driver, 둘째);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_START_018, async () => {
    await test.step('두 번째 사용자 계정을 더하고 마지막 사용 계정으로 두기', async () => {
      await 두번째계정더하기(driver, 둘째);
      await 계정으로전환(driver, 둘째);
      await verify('일반 회원과 두 번째 사용자 두 계정 로그인 상태', (await 앱에계정있나(driver, 회원)) && (await 앱에계정있나(driver, 둘째)), true, { blocker: true });
      await verify('마지막 사용 계정 두 번째 사용자', (await 지금계정사용자명(driver)).startsWith(`@${사용자명(둘째.아이디)}@`), true, { blocker: true });
    });
    await test.step('두 계정이 있는 채 앱 실행', async () => {
      await 앱다시켜기(driver, 꾸러미);
      await 권한창답하기(driver, '허용', 5_000);
      await verify('두 번째 사용자의 [홈] 화면이 노출된다', (await 지금계정사용자명(driver)).startsWith(`@${사용자명(둘째.아이디)}@`), true);
    });
  });

  await test.case(FN_MULTI_012, async () => {
    await test.step('[계정 추가]로 일반 회원 다시 로그인', async () => {
      await 홈에들어가기(driver);
      await verify('일반 회원 저장 상태', (await 계정줄수(driver, 회원)) >= 1, true, { blocker: true });
      const 시트 = new 계정전환시트(driver);
      await 시트.프로필탭에서열기();
      await 시트.계정추가누르기();
      await new 시작화면(driver).로그인열기();
      await 로그인서버고르고다음(driver, 서버);
      await 웹승인화면까지로그인(driver, 회원);
      await 웹승인누르기(driver);
      await 권한창답하기(driver, '허용', 10_000);
      await 홈에들어가기(driver);
      await verify('계정 전환 시트에 일반 회원 줄이 1개만 표시된다', await 계정줄수(driver, 회원), 1);
    });
  });

  await test.case(FN_SHARE_013, async () => {
    await test.step('두 계정 로그인 상태에서 딥링크 mastodon://share?text=QA두계정 진입', async () => {
      await 두번째계정더하기(driver, 둘째);
      await verify('두 번째 사용자 계정 추가 로그인 상태', await 앱에계정있나(driver, 둘째), true, { blocker: true });
      await 공유.딥링크로열기('mastodon://share?text=QA두계정');
      await verify('[계정 선택] 창', (await 공유.떴나()) && (await 공유.계정창제목읽기()) !== '', true, { blocker: true });
      await verify('"계정 선택" 창이 노출된다', await 공유.계정창제목읽기(), '계정 선택');
      const 줄들 = await 공유.계정창줄들();
      await verify('창에 일반 회원의 @이름@도메인 줄이 표시된다', 줄들.includes(계정줄(회원.아이디)), true);
      await verify('창에 두 번째 사용자의 @이름@도메인 줄이 표시된다', 줄들.includes(계정줄(둘째.아이디)), true);
    });
    await test.step('[계정 선택] 창에서 디바이스 뒤로 가기', async () => {
      await driver.back();
      await verify('[계정 선택] 창과 공유 화면이 닫힌다', await 계정창과공유화면닫혔나(), true);
      if (!(await 공유.닫혔나(2_000))) await driver.back();
    });
  });
});
