import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 가입값만들기, 가입된계정수, 가입양식새로열기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_018 = defineCase({
  tcId: 'MDA-FN-SIGNUP-018',
  name: '[계정 만들기] 화면 [다음] 버튼 빠르게 두 번 선택 시 계정 전환 시트에 가입한 계정이 1개만 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 일회용 계정 없음 — 대상 서버가 가입 요청을 횟수 제한으로 막아("요청 횟수 제한에 도달했습니다") [다음] 뒤 가입이 진행되지 않는다',
  techniques: ['오류 추정'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-103',
  name: '가입 양식 다음 버튼을 빠르게 두 번 눌러 가입한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_018],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_018, async () => {
    await test.step('[다음] 버튼 빠르게 두 번 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      const 값 = 가입값만들기();
      await 가입.모두적기(값);
      await 가입.다음두번누르기();
      if (await 될때까지(driver, async () => !(await driver.getCurrentPackage()).includes(꾸러미), 5_000)) await driver.activateApp(꾸러미);
      await verify('계정 전환 시트에 가입한 계정이 1개만 표시된다', await 가입된계정수(driver, 값.사용자명), 1);
    });
  });
});
