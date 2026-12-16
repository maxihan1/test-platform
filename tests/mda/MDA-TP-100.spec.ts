import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 수신함떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_017 = defineCase({
  tcId: 'MDA-FN-SIGNUP-017',
  name: '[계정 만들기] 화면 사용자명 "tc_signup" 으로 시작하는 값으로 [다음] 버튼 선택 시 [수신함 확인하기] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-100',
  name: '가입 양식을 끝까지 보내 이메일 확인 화면으로 간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_017],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_017, async () => {
    await test.step('사용자명 "tc_signup" 으로 시작하는 값으로 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기());
      await 가입.다음누르기();
      await verify('[수신함 확인하기] 화면으로 이동한다', await 수신함떴나(driver), true);
    });
  });
});
