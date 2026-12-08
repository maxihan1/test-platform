import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입결과기다리기, 가입값만들기, 가입양식새로열기, 가입이름만들기, 수신함떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_040 = defineCase({
  tcId: 'MDA-FN-SIGNUP-040',
  name: '[계정 만들기] 화면 사용자명 입력칸에 "tc_signup" 으로 시작하는 30자 입력 후 [다음] 버튼 선택 시 [수신함 확인하기] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SIGNUP_041 = defineCase({
  tcId: 'MDA-FN-SIGNUP-041',
  name: '[계정 만들기] 화면 사용자명 입력칸에 "tc_signup" 으로 시작하는 31자 입력 후 [다음] 버튼 선택 시 [수신함 확인하기] 화면으로 이동하지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-098',
  name: '가입 양식 — 사용자명 길이 한도로 보내 30자로 가입한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_040, FN_SIGNUP_041],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_040, async () => {
    await test.step('사용자명 입력칸에 "tc_signup" 으로 시작하는 30자 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기(가입이름만들기(30)));
      await 가입.다음누르기();
      await verify('[수신함 확인하기] 화면으로 이동한다', await 수신함떴나(driver), true);
    });
  });

  await test.case(FN_SIGNUP_041, async () => {
    await test.step('사용자명 입력칸에 "tc_signup" 으로 시작하는 31자 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기(가입이름만들기(31)));
      await 가입.다음누르기();
      await verify('[수신함 확인하기] 화면으로 이동하지 않는다', (await 가입결과기다리기(driver)) === '수신함', false);
    });
  });
});
