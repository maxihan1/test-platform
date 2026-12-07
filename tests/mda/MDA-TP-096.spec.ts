import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입결과기다리기, 가입값만들기, 가입양식새로열기, 가입이름만들기, 가입칸오류읽기, 시스템토스트떴나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_039 = defineCase({
  tcId: 'MDA-FN-SIGNUP-039',
  name: '[계정 만들기] 화면 사용자명 입력칸에 "tc-signup" 입력 후 [다음] 버튼 선택 시 [수신함 확인하기] 화면으로 이동하지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
    사용자명: z.string().min(1).describe('넣을 사용자명 — 하이픈이 든 이름').default('tc-signup'),
  }),
  expected: null,
});

const FN_SIGNUP_046 = defineCase({
  tcId: 'MDA-FN-SIGNUP-046',
  name: '[계정 만들기] 화면 사용자명 입력칸에 "tc.signup" 입력 후 [다음] 버튼 선택 시 사용자명 입력칸 아래 서버 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().min(1).describe('넣을 사용자명 — 점이 든 이름').default('tc.signup'),
  }),
  expected: null,
});

const FN_SIGNUP_044 = defineCase({
  tcId: 'MDA-FN-SIGNUP-044',
  name: '[계정 만들기] 화면 사용자명 입력칸에 31자 입력 후 [다음] 버튼 선택 시 사용자명 입력칸 아래 서버 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_045 = defineCase({
  tcId: 'MDA-FN-SIGNUP-045',
  name: '[계정 만들기] 화면 암호 두 칸에 73자 입력 후 [다음] 버튼 선택 시 암호 입력칸 아래 서버 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    암호: z.string().min(73).describe('두 암호 칸에 넣을 암호 — 73자 이상').default(`Tcsignup2026!${'a'.repeat(60)}`),
  }),
  expected: null,
});

const FN_SIGNUP_038 = defineCase({
  tcId: 'MDA-FN-SIGNUP-038',
  name: '[계정 만들기] 화면 칸을 못 찾는 오류가 나는 값으로 [다음] 버튼 선택 시 가입 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 칸을 못 찾는 가입 오류 — 서버가 칸 없는 가입 오류로 응답하게 할 방법이 없다. 서버 선택 화면에서 가입 화면까지 가 봤다 (해 본 것: 20261205105312903-초대링크만료.json · 가입 경로 서버 선택 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-096',
  name: '가입 양식 — 사용자명 · 비밀번호 형식과 길이 오류로 보내 서버 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_039, FN_SIGNUP_046, FN_SIGNUP_044, FN_SIGNUP_045, FN_SIGNUP_038],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 서버가 거절하는 값만 보낸다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_039, async ({ params: 값 }) => {
    await test.step('사용자명 입력칸에 "tc-signup" 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 사용자명: 값.사용자명 });
      await 가입.다음누르기();
      await verify('[수신함 확인하기] 화면으로 이동하지 않는다', (await 가입결과기다리기(driver)) === '수신함', false);
    });
  });

  await test.case(FN_SIGNUP_046, async ({ params: 값 }) => {
    await test.step('사용자명 입력칸에 "tc.signup" 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 사용자명: 값.사용자명 });
      await 가입.다음누르기();
      await verify('사용자명 입력칸 아래 서버 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '사용자명')) !== '', true);
    });
  });

  await test.case(FN_SIGNUP_044, async () => {
    await test.step('사용자명 입력칸에 31자 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기(가입이름만들기(31)));
      await 가입.다음누르기();
      await verify('사용자명 입력칸 아래 서버 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '사용자명')) !== '', true);
    });
  });

  await test.case(FN_SIGNUP_045, async ({ params: 값 }) => {
    await test.step('암호 두 칸에 73자 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 암호: 값.암호, '암호 확인': 값.암호 });
      await 가입.다음누르기();
      await verify('암호 입력칸 아래 서버 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '암호')) !== '', true);
    });
  });

  await test.case(FN_SIGNUP_038, async () => {
    await test.step('칸을 못 찾는 오류가 나는 값으로 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기());
      await 가입.다음누르기();
      await verify('가입 오류 토스트가 노출된다', await 시스템토스트떴나(driver), true);
    });
  });
});
