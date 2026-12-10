import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 하단탭 } from './components/tabbar.component.js';
import { 가입값만들기, 가입양식새로열기, 가입칸비었나, 수신함떴나, 수신함에서계정전환열기, 전환시트계정수 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SIGNUP_057 = defineCase({
  tcId: 'MDA-FN-SIGNUP-057',
  name: '[계정 만들기] 화면 이메일 입력칸에 앞부분에 ".." 이 든 주소 입력 후 [다음] 버튼 선택 시 [수신함 확인하기] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면', '사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SIGNUP_049 = defineCase({
  tcId: 'MDA-FN-SIGNUP-049',
  name: '[계정 만들기] 화면 가입 완료 후 [수신함 확인하기] 화면 왼쪽 위 화살표 선택 시 계정 전환 시트에 가입한 계정이 표시된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면', '사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-198',
  name: '가입 양식을 보내 수신함 확인 화면으로 가고 뒤로 가 계정 전환 시트를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_057, FN_SIGNUP_049],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;
  const 가입이름앞 = 'tc_signup';
  const 적은값확인 = async (값: Record<'사용자명' | '이메일', string>): Promise<boolean> =>
    (await 가입.칸읽기('사용자명')) === 값.사용자명 &&
    (await 가입.칸읽기('이메일')) === 값.이메일 &&
    !(await 가입칸비었나(driver, '암호')) &&
    !(await 가입칸비었나(driver, '암호 확인'));

  await test.cleanup('치울 것 없음 — 가입한 계정은 이메일 확인 전이라 지울 경로가 가이드에 없다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_SIGNUP_057, async () => {
    await test.step('이메일 입력칸에 앞부분에 ".." 이 든 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      const 값 = 가입값만들기();
      await 가입.모두적기(값);
      await verify('사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태', await 적은값확인(값), true, { blocker: true });
      await 가입.칸적기('이메일', 값.이메일.replace(가입이름앞, 'tc..signup'));
      await 가입.다음누르기();
      await verify('[수신함 확인하기] 화면으로 이동한다', await 수신함떴나(driver), true);
    });
  });

  await test.case(FN_SIGNUP_049, async () => {
    await test.step('가입 완료 후 [수신함 확인하기] 화면 왼쪽 위 화살표 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      const 값 = 가입값만들기();
      await 가입.모두적기(값);
      await verify('사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태', await 적은값확인(값), true, { blocker: true });
      await 가입.다음누르기();
      await verify('[수신함 확인하기] 화면이 노출된다', await 수신함떴나(driver), true, { blocker: true });
      await 수신함에서계정전환열기(driver);
      await verify('계정 전환 시트에 가입한 계정이 표시된다', (await 전환시트계정수(driver, 가입이름앞)) >= 1, true);
      await driver.back();
      await verify('하단 탭이 노출되지 않는다', await new 하단탭(driver).보이나('홈', 5_000), false);
    });
  });
});
